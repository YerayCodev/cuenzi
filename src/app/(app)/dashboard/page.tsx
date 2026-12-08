import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { MonthPicker } from "@/components/month-picker";
import { PageHeader } from "@/components/page-header";
import { SourceBadge } from "@/components/source-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { currentMonth, isMonth, monthLabel } from "@/lib/dates";
import { getAccountsWithBalance, getCatalogs } from "@/lib/data/integration";
import { getExpensesByCategory, getMonthTotals, getTransactions } from "@/lib/data/mongodb";
import { accountTypeLabels, formatDate, formatMXN } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ExpensesChart, type ChartSlice } from "./expenses-chart";

export const metadata: Metadata = { title: "Dashboard · Cuenzi" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { mes } = await searchParams;
  const month = isMonth(mes) ? mes : currentMonth();

  // 1) Supabase: cuentas y categorías del usuario.
  const { accounts, accountsById, categoriesById } = await getCatalogs(user.id);

  // 2) MongoDB: movimientos, totales y agregaciones.
  const [accountBalances, monthTotals, expensesByCategory, recent] = await Promise.all([
    getAccountsWithBalance(user.id, accounts),
    getMonthTotals(user.id, month),
    getExpensesByCategory(user.id, month),
    getTransactions(user.id, {}, 6),
  ]);

  // 3) Integración: saldo = saldo inicial (SQL) + ingresos − gastos (NoSQL).
  const totalBalance = accountBalances.reduce((s, a) => s + a.balance, 0);
  const net = monthTotals.income - monthTotals.expense;

  // Nombres y colores (Supabase) para cada gasto agrupado (MongoDB).
  const chartData: ChartSlice[] = [...expensesByCategory].map(([categoryId, total]) => {
    const category = categoriesById.get(categoryId);
    return {
      name: category?.name ?? "Sin categoría",
      value: total,
      color: category?.color ?? "#64748b",
    };
  });

  return (
    <>
      <PageHeader title="Dashboard" description="Resumen de tus finanzas personales.">
        <MonthPicker month={month} basePath="/dashboard" />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="Balance disponible"
          value={formatMXN(totalBalance)}
          hint="Todas tus cuentas"
          highlight
        />
        <StatCard
          icon={TrendingUp}
          label="Ingresos del mes"
          value={formatMXN(monthTotals.income)}
          valueClass="text-primary"
          hint={monthLabel(month)}
        />
        <StatCard
          icon={TrendingDown}
          label="Gastos del mes"
          value={formatMXN(monthTotals.expense)}
          valueClass="text-red-400"
          hint={monthLabel(month)}
        />
        <StatCard
          icon={Scale}
          label="Ahorro del mes"
          value={formatMXN(net)}
          valueClass={net < 0 ? "text-red-400" : undefined}
          hint={`${monthTotals.count} movimientos`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Gastos por categoría</CardTitle>
            <CardDescription>{monthLabel(month)}</CardDescription>
            <CardAction className="flex gap-1">
              <SourceBadge source="mongodb" />
              <SourceBadge source="supabase" />
            </CardAction>
          </CardHeader>
          <CardContent>
            {chartData.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No hay gastos registrados en este mes.
              </p>
            ) : (
              <ExpensesChart data={chartData} />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Saldo por cuenta</CardTitle>
            <CardDescription>Saldo inicial + ingresos − gastos</CardDescription>
            <CardAction>
              <Link href="/cuentas" className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
                <ArrowRight />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="grid gap-3">
            {accountBalances.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Crea una cuenta para empezar.
              </p>
            )}
            {accountBalances.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.name}</p>
                  <p className="text-xs text-muted-foreground">{accountTypeLabels[a.type]}</p>
                </div>
                <span className={cn("text-sm font-semibold tabular-nums", a.balance < 0 && "text-red-400")}>
                  {formatMXN(a.balance)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Movimientos recientes</CardTitle>
          <CardDescription>Los últimos registros de MongoDB con nombres de Supabase</CardDescription>
          <CardAction>
            <Link href="/movimientos" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Ver todos
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-1">
          {recent.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Aún no hay movimientos.</p>
          )}
          {recent.map((t) => {
            const category = categoriesById.get(t.categoryId);
            const account = accountsById.get(t.accountId);
            const isIncome = t.type === "income";
            return (
              <div key={t.id} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-muted/50">
                <div className="flex min-w-0 items-center gap-3">
                  {category ? (
                    <CategoryIcon icon={category.icon} color={category.color} />
                  ) : (
                    <span className="flex size-8 items-center justify-center rounded-lg bg-muted">
                      {isIncome ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {category?.name ?? "Sin categoría"} · {account?.name ?? "—"} · {formatDate(t.date)}
                    </p>
                  </div>
                </div>
                <span
                  className={cn("shrink-0 text-sm font-medium tabular-nums", isIncome ? "text-primary" : "text-red-400")}
                >
                  {isIncome ? "+" : "−"}
                  {formatMXN(t.amount)}
                </span>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  valueClass,
  highlight,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint: string;
  valueClass?: string;
  highlight?: boolean;
}) {
  return (
    <Card className={cn(highlight && "bg-gradient-to-br from-primary/15 to-card ring-1 ring-primary/20")}>
      <CardContent className="grid gap-3">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-sm">{label}</span>
          <Icon className={cn("size-4", highlight && "text-primary")} />
        </div>
        <p className={cn("text-2xl font-semibold tracking-tight tabular-nums", valueClass)}>{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
