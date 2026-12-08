import type { Metadata } from "next";
import { Pencil, Plus } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { DeleteButton } from "@/components/delete-button";
import { FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { SourceBadge } from "@/components/source-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/data/supabase";
import type { Category } from "@/lib/types";
import { createCategory, deleteCategory, updateCategory } from "./actions";
import { CategoryFields } from "./category-fields";

export const metadata: Metadata = { title: "Categorías · Cuenzi" };

export default async function CategoriasPage() {
  const user = await requireUser();
  const categories = await getCategories(user.id);
  const expenses = categories.filter((c) => c.type === "expense");
  const incomes = categories.filter((c) => c.type === "income");

  return (
    <>
      <PageHeader title="Categorías" description="Clasifica tus ingresos y gastos.">
        <FormDialog
          title="Nueva categoría"
          description="Se guardará en Supabase (tabla categories)."
          submitLabel="Crear categoría"
          action={createCategory}
          trigger={
            <Button>
              <Plus /> Nueva categoría
            </Button>
          }
        >
          <CategoryFields />
        </FormDialog>
      </PageHeader>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        Origen de los datos: <SourceBadge source="supabase" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CategoryList title="Gastos" items={expenses} />
        <CategoryList title="Ingresos" items={incomes} />
      </div>
    </>
  );
}

function CategoryList({ title, items }: { title: string; items: Category[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {title}
          <span className="text-xs font-normal text-muted-foreground">{items.length}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-1">
        {items.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">Sin categorías todavía.</p>
        )}
        {items.map((category) => (
          <div
            key={category.id}
            className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <CategoryIcon icon={category.icon} color={category.color} />
              <span className="truncate text-sm">{category.name}</span>
            </div>
            <div className="flex">
              <FormDialog
                title="Editar categoría"
                submitLabel="Guardar cambios"
                action={updateCategory.bind(null, category.id)}
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label="Editar">
                    <Pencil className="text-muted-foreground" />
                  </Button>
                }
              >
                <CategoryFields category={category} />
              </FormDialog>
              <DeleteButton
                title="Eliminar categoría"
                description={`Se eliminará "${category.name}". Esta acción no se puede deshacer.`}
                action={deleteCategory.bind(null, category.id)}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
