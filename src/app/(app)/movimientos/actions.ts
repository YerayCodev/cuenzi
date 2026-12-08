"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dayToDate } from "@/lib/dates";
import { validateReferences } from "@/lib/data/integration";
import { toObjectId, transactionsCollection } from "@/lib/data/mongodb";
import type { ActionState } from "@/lib/types";

const transactionSchema = z.object({
  title: z.string().trim().min(1, "Escribe un concepto").max(80, "Máximo 80 caracteres"),
  description: z.string().trim().max(300, "Máximo 300 caracteres"),
  type: z.enum(["income", "expense"], { error: "Elige ingreso o gasto" }),
  amount: z.coerce
    .number({ error: "El monto debe ser un número" })
    .positive("El monto debe ser mayor a 0")
    .max(99999999, "Monto fuera de rango"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha válida"),
  accountId: z.uuid("Elige una cuenta"),
  categoryId: z.uuid("Elige una categoría"),
});

async function parseAndValidate(userId: string, formData: FormData) {
  const parsed = transactionSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    type: formData.get("type"),
    amount: formData.get("amount"),
    date: formData.get("date"),
    accountId: formData.get("accountId"),
    categoryId: formData.get("categoryId"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;

  // Integración: la cuenta y la categoría viven en Supabase.
  const { category, error } = await validateReferences(userId, parsed.data);
  if (error) return { error } as const;
  if (category!.type !== parsed.data.type) {
    return { error: "La categoría no corresponde al tipo de movimiento" } as const;
  }

  const { date, amount, ...rest } = parsed.data;
  return { data: { ...rest, amount: Math.round(amount * 100) / 100, date: dayToDate(date) } } as const;
}

function refresh() {
  revalidatePath("/movimientos");
  revalidatePath("/dashboard");
  revalidatePath("/cuentas");
  revalidatePath("/presupuestos");
}

export async function createTransaction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const result = await parseAndValidate(user.id, formData);
  if ("error" in result) return { error: result.error };

  const now = new Date();
  const col = await transactionsCollection();
  await col.insertOne({
    ...result.data,
    userId: user.id,
    createdAt: now,
    updatedAt: now,
  });

  refresh();
  return { ok: true, message: "Movimiento registrado" };
}

export async function updateTransaction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const _id = toObjectId(id);
  if (!_id) return { error: "Movimiento no válido" };

  const result = await parseAndValidate(user.id, formData);
  if ("error" in result) return { error: result.error };

  const col = await transactionsCollection();
  const { matchedCount } = await col.updateOne(
    { _id, userId: user.id },
    { $set: { ...result.data, updatedAt: new Date() } },
  );
  if (matchedCount === 0) return { error: "No se encontró el movimiento" };

  refresh();
  return { ok: true, message: "Movimiento actualizado" };
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  const user = await requireUser();
  const _id = toObjectId(id);
  if (!_id) return { error: "Movimiento no válido" };

  const col = await transactionsCollection();
  const { deletedCount } = await col.deleteOne({ _id, userId: user.id });
  if (deletedCount === 0) return { error: "No se encontró el movimiento" };

  refresh();
  return { ok: true, message: "Movimiento eliminado" };
}
