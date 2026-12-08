"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { categoryIcons } from "@/components/category-icon";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Escribe un nombre").max(40, "Máximo 40 caracteres"),
  type: z.enum(["income", "expense"], { error: "Elige ingreso o gasto" }),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color no válido"),
  icon: z.string().refine((v) => v in categoryIcons, "Ícono no válido"),
});

function parse(formData: FormData) {
  return categorySchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    color: formData.get("color"),
    icon: formData.get("icon"),
  });
}

function refresh() {
  revalidatePath("/categorias");
  revalidatePath("/dashboard");
  revalidatePath("/movimientos");
  revalidatePath("/presupuestos");
}

function friendlyError(code?: string) {
  return code === "23505"
    ? "Ya tienes una categoría con ese nombre y tipo"
    : "No se pudo guardar la categoría";
}

export async function createCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ ...parsed.data, user_id: user.id });

  if (error) return { error: friendlyError(error.code) };
  refresh();
  return { ok: true, message: "Categoría creada" };
}

export async function updateCategory(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: friendlyError(error.code) };
  refresh();
  return { ok: true, message: "Categoría actualizada" };
}

export async function deleteCategory(id: string): Promise<ActionState> {
  const user = await requireUser();

  // Integridad entre bases: la categoría (Supabase) no debe estar en uso
  // por movimientos o presupuestos guardados en MongoDB.
  const db = await getDb();
  const [movements, budgets] = await Promise.all([
    db.collection("transactions").countDocuments({ userId: user.id, categoryId: id }, { limit: 1 }),
    db.collection("budgets").countDocuments({ userId: user.id, categoryId: id }, { limit: 1 }),
  ]);
  if (movements > 0 || budgets > 0) {
    return { error: "La categoría está en uso por movimientos o presupuestos." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: "No se pudo eliminar la categoría" };
  refresh();
  return { ok: true, message: "Categoría eliminada" };
}
