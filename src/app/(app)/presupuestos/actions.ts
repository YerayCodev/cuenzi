"use server";

import { MongoServerError } from "mongodb";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { validateReferences } from "@/lib/data/integration";
import { budgetsCollection, toObjectId } from "@/lib/data/mongodb";
import type { ActionState } from "@/lib/types";

const budgetSchema = z.object({
  categoryId: z.uuid("Elige una categoría"),
  amount: z.coerce
    .number({ error: "El monto debe ser un número" })
    .positive("El monto debe ser mayor a 0")
    .max(99999999, "Monto fuera de rango"),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Elige un mes válido"),
});

async function parseAndValidate(userId: string, formData: FormData) {
  const parsed = budgetSchema.safeParse({
    categoryId: formData.get("categoryId"),
    amount: formData.get("amount"),
    month: formData.get("month"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;

  // Integración: la categoría vive en Supabase y debe ser de gasto.
  const { category, error } = await validateReferences(userId, parsed.data);
  if (error) return { error } as const;
  if (category!.type !== "expense") {
    return { error: "Los presupuestos solo aplican a categorías de gasto" } as const;
  }

  return {
    data: { ...parsed.data, amount: Math.round(parsed.data.amount * 100) / 100 },
  } as const;
}

function duplicateMessage(error: unknown) {
  return error instanceof MongoServerError && error.code === 11000
    ? "Ya existe un presupuesto para esa categoría en ese mes"
    : "No se pudo guardar el presupuesto";
}

function refresh() {
  revalidatePath("/presupuestos");
  revalidatePath("/dashboard");
}

export async function createBudget(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const result = await parseAndValidate(user.id, formData);
  if ("error" in result) return { error: result.error };

  try {
    const now = new Date();
    const col = await budgetsCollection();
    await col.insertOne({ ...result.data, userId: user.id, createdAt: now, updatedAt: now });
  } catch (error) {
    return { error: duplicateMessage(error) };
  }

  refresh();
  return { ok: true, message: "Presupuesto creado" };
}

export async function updateBudget(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const _id = toObjectId(id);
  if (!_id) return { error: "Presupuesto no válido" };

  const result = await parseAndValidate(user.id, formData);
  if ("error" in result) return { error: result.error };

  try {
    const col = await budgetsCollection();
    const { matchedCount } = await col.updateOne(
      { _id, userId: user.id },
      { $set: { ...result.data, updatedAt: new Date() } },
    );
    if (matchedCount === 0) return { error: "No se encontró el presupuesto" };
  } catch (error) {
    return { error: duplicateMessage(error) };
  }

  refresh();
  return { ok: true, message: "Presupuesto actualizado" };
}

export async function deleteBudget(id: string): Promise<ActionState> {
  const user = await requireUser();
  const _id = toObjectId(id);
  if (!_id) return { error: "Presupuesto no válido" };

  const col = await budgetsCollection();
  const { deletedCount } = await col.deleteOne({ _id, userId: user.id });
  if (deletedCount === 0) return { error: "No se encontró el presupuesto" };

  refresh();
  return { ok: true, message: "Presupuesto eliminado" };
}
