import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { DeleteButton } from "@/components/delete-button";
import { FormDialog } from "@/components/form-dialog";
import { NativeSelect } from "@/components/native-select";
import { PageHeader } from "@/components/page-header";
import { SourceBadge } from "@/components/source-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { dayToDate, isDay, todayISO } from "@/lib/dates";
import { getCatalogs } from "@/lib/data/integration";
import { getTransactions, type TransactionFilters } from "@/lib/data/mongodb";
import { formatDate, formatMXN } from "@/lib/format";
import { createTransaction, deleteTransaction, updateTransaction } from "./actions";
import { TransactionFields } from "./transaction-fields";

export const metadata: Metadata = { title: "Movimientos · Cuenzi" };

export default async function MovimientosPage({ searchParams }: PageProps<"/movimientos">) {
  const user = await requireUser();
  const params = await searchParams;
  const desde = typeof params.desde === "string" && isDay(params.desde) ? params.desde : "";
  const hasta = typeof params.hasta === "string" && isDay(params.hasta) ? params.hasta : "";
  const categoria = typeof params.categoria === "string" ? params.categoria : "";
  const tipo = params.tipo === "income" || params.tipo === "expense" ? params.tipo : "";

  const filters: TransactionFilters = {};
  if (desde) filters.from = dayToDate(desde);
  if (hasta) filters.to = new Date(dayToDate(hasta).getTime() + 86_400_000);
  if (categoria) filters.categoryId = categoria;
  if (tipo) filters.type = tipo;

  // Supabase (cuentas y categorías) + MongoDB (movimientos) en paralelo.
  const [{ accounts, categories, accountsById, categoriesById }, transactions] = await Promise.all([
    getCatalogs(user.id),
    getTransactions(user.id, filters),
  ]);

  const today = todayISO();
  const accountOptions = accounts.map(({ id, name }) => ({ id, name }));
  const categoryOptions = categories.map(({ id, name, type }) => ({ id, name, type }));
  const totalIncome = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const hasFilters = Boolean(desde || hasta || categoria || tipo);

  return (
    <>
      <PageHeader title="Movimientos" description="Registra y consulta tus ingresos y gastos.">
        <FormDialog
          title="Nuevo movimiento"
          description="Se guardará en MongoDB (colección transactions)."
          submitLabel="Registrar"
          action={createTransaction}
          trigger={
            <Button>
              <Plus /> Nuevo movimiento
            </Button>
          }
        >
          <TransactionFields accounts={accountOptions} categories={categoryOptions} today={today} />
        </FormDialog>
      </PageHeader>

      {/* Filtros (formulario GET: quedan en la URL) */}
      <Card>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.3fr_1fr_auto] lg:items-end">
            <div className="grid gap-1.5">
              <Label htmlFor="desde" className="text-xs text-muted-foreground">Desde</Label>
              <Input id="desde" name="desde" type="date" defaultValue={desde} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="hasta" className="text-xs text-muted-foreground">Hasta</Label>
              <Input id="hasta" name="hasta" type="date" defaultValue={hasta} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="categoria" className="text-xs text-muted-foreground">Categoría</Label>
              <NativeSelect id="categoria" name="categoria" defaultValue={categoria}>
                <option value="">Todas</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type === "income" ? "ingreso" : "gasto"})
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="tipo" className="text-xs text-muted-foreground">Tipo</Label>
              <NativeSelect id="tipo" name="tipo" defaultValue={tipo}>
                <option value="">Todos</option>
                <option value="income">Ingresos</option>
                <option value="expense">Gastos</option>
              </NativeSelect>
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="secondary">Filtrar</Button>
              {hasFilters && (
                <Link href="/movimientos" className={buttonVariants({ variant: "ghost" })}>
                  Limpiar
                </Link>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          Movimientos <SourceBadge source="mongodb" /> · Cuentas y categorías <SourceBadge source="supabase" />
        </div>
        <div className="flex gap-4 text-sm">
          <span>
            Ingresos <span className="font-medium text-primary tabular-nums">{formatMXN(totalIncome)}</span>
          </span>
          <span>
            Gastos <span className="font-medium text-red-400 tabular-nums">{formatMXN(totalExpense)}</span>
          </span>
        </div>
      </div>

      <Card className="py-0">
        {transactions.length === 0 ? (
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {hasFilters ? "No hay movimientos con esos filtros." : "Aún no registras movimientos."}
          </CardContent>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Concepto</TableHead>
                <TableHead className="hidden md:table-cell">Categoría</TableHead>
                <TableHead className="hidden sm:table-cell">Cuenta</TableHead>
                <TableHead className="hidden sm:table-cell">Fecha</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead className="w-20 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((t) => {
                const category = categoriesById.get(t.categoryId);
                const account = accountsById.get(t.accountId);
                const isIncome = t.type === "income";
                return (
                  <TableRow key={t.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={
                            "flex size-8 shrink-0 items-center justify-center rounded-lg " +
                            (isIncome ? "bg-primary/10 text-primary" : "bg-red-500/10 text-red-400")
                          }
                        >
                          {isIncome ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{t.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {t.description || <span className="sm:hidden">{formatDate(t.date)}</span>}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {category ? (
                        <span className="flex items-center gap-2">
                          <CategoryIcon icon={category.icon} color={category.color} className="size-6" />
                          {category.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Sin categoría</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {account?.name ?? "—"}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatDate(t.date)}
                    </TableCell>
                    <TableCell
                      className={"text-right font-medium tabular-nums " + (isIncome ? "text-primary" : "text-red-400")}
                    >
                      {isIncome ? "+" : "−"}
                      {formatMXN(t.amount)}
                    </TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end">
                        <FormDialog
                          title="Editar movimiento"
                          submitLabel="Guardar cambios"
                          action={updateTransaction.bind(null, t.id)}
                          trigger={
                            <Button variant="ghost" size="icon-sm" aria-label="Editar">
                              <Pencil className="text-muted-foreground" />
                            </Button>
                          }
                        >
                          <TransactionFields
                            accounts={accountOptions}
                            categories={categoryOptions}
                            today={today}
                            transaction={t}
                          />
                        </FormDialog>
                        <DeleteButton
                          title="Eliminar movimiento"
                          description={`Se eliminará "${t.title}" por ${formatMXN(t.amount)}.`}
                          action={deleteTransaction.bind(null, t.id)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  );
}
