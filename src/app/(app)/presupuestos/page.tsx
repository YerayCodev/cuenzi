import type { Metadata } from "next";
import { Pencil, Plus } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { DeleteButton } from "@/components/delete-button";
import { FormDialog } from "@/components/form-dialog";
import { MonthPicker } from "@/components/month-picker";
import { PageHeader } from "@/components/page-header";
import { SourceBadge } from "@/components/source-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth";
import { currentMonth, isMonth, monthLabel } from "@/lib/dates";
import { getCatalogs } from "@/lib/data/integration";
import { getBudgets, getExpensesByCategory } from "@/lib/data/mongodb";
import { formatMXN } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BudgetFields } from "./budget-fields";
import { createBudget, deleteBudget, updateBudget } from "./actions";

export const metadata: Metadata = { title: "Presupuestos · Cuenzi" };

export default async function PresupuestosPage({ searchParams }: PageProps<"/presupuestos">) {
  const user = await requireUser();
  const { mes } = await searchParams;
  const month = isMonth(mes) ? mes : currentMonth();

  // Presupuestos y gastos (MongoDB) + categorías (Supabase).
  const [{ categories, categoriesById }, budgets, spentByCategory] = await Promise.all([
    getCatalogs(user.id),
    getBudgets(user.id, month),
    getExpensesByCategory(user.id, month),
  ]);

  const expenseCategories = categories
    .filter((c) => c.type === "expense")
    .map(({ id, name }) => ({ id, name }));

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + (spentByCategory.get(b.categoryId) ?? 0), 0);

  return (
    <>
      <PageHeader title="Presupuestos" description="Define cuánto quieres gastar por categoría cada mes.">
        <FormDialog
          title="Nuevo presupuesto"
          description="Se guardará en MongoDB (colección budgets)."
          submitLabel="Crear presupuesto"
          action={createBudget}
          trigger={
            <Button>
              <Plus /> Nuevo presupuesto
            </Button>
          }
        >
          <BudgetFields categories={expenseCategories} month={month} />
        </FormDialog>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <MonthPicker month={month} basePath="/presupuestos" />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          Presupuestos y gastos <SourceBadge source="mongodb" /> · Categorías <SourceBadge source="supabase" />
        </div>
      </div>

      {budgets.length > 0 && (
        <Card>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <Stat label="Presupuestado" value={formatMXN(totalBudget)} />
            <Stat label="Gastado" value={formatMXN(totalSpent)} />
            <Stat
              label="Disponible"
              value={formatMXN(totalBudget - totalSpent)}
              className={totalBudget - totalSpent < 0 ? "text-red-400" : "text-primary"}
            />
          </CardContent>
        </Card>
      )}

      {budgets.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No hay presupuestos para {monthLabel(month).toLowerCase()}.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((budget) => {
            const category = categoriesById.get(budget.categoryId);
            const spent = spentByCategory.get(budget.categoryId) ?? 0;
            const remaining = budget.amount - spent;
            const pct = Math.min(100, Math.round((spent / budget.amount) * 100));
            const over = remaining < 0;

            return (
              <Card key={budget.id}>
                <CardContent className="grid gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryIcon icon={category?.icon ?? "tag"} color={category?.color ?? "#64748b"} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{category?.name ?? "Categoría eliminada"}</p>
                        <p className="text-xs text-muted-foreground">
                          Límite {formatMXN(budget.amount)}
                        </p>
                      </div>
                    </div>
                    <div className="flex">
                      <FormDialog
                        title="Editar presupuesto"
                        submitLabel="Guardar cambios"
                        action={updateBudget.bind(null, budget.id)}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label="Editar">
                            <Pencil className="text-muted-foreground" />
                          </Button>
                        }
                      >
                        <BudgetFields categories={expenseCategories} month={month} budget={budget} />
                      </FormDialog>
                      <DeleteButton
                        title="Eliminar presupuesto"
                        description={`Se eliminará el presupuesto de "${category?.name ?? "esta categoría"}".`}
                        action={deleteBudget.bind(null, budget.id)}
                      />
                    </div>
                  </div>

                  <Progress
                    value={pct}
                    className={cn(
                      "[&_[data-slot=progress-track]]:h-2",
                      over && "[&_[data-slot=progress-indicator]]:bg-red-500",
                    )}
                  />

                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Gastado <span className="font-medium text-foreground tabular-nums">{formatMXN(spent)}</span>
                    </span>
                    <span className={cn("font-medium tabular-nums", over ? "text-red-400" : "text-primary")}>
                      {over ? `Excedido ${formatMXN(-remaining)}` : `Quedan ${formatMXN(remaining)}`}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-xl font-semibold tabular-nums", className)}>{value}</p>
    </div>
  );
}
