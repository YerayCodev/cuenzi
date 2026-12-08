"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

const accountSchema = z.object({
  name: z.string().trim().min(1, "Escribe un nombre").max(60, "Máximo 60 caracteres"),
  type: z.enum(["cash", "debit", "credit", "savings"], { error: "Elige un tipo de cuenta" }),
  initial_balance: z.coerce
    .number({ error: "El saldo debe ser un número" })
    .min(-99999999, "Saldo fuera de rango")
    .max(99999999, "Saldo fuera de rango"),
});

function parse(formData: FormData) {
  return accountSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    initial_balance: formData.get("initial_balance") || 0,
  });
}

function refresh() {
  revalidatePath("/cuentas");
  revalidatePath("/dashboard");
  revalidatePath("/movimientos");
}

export async function createAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("accounts")
    .insert({ ...parsed.data, user_id: user.id, currency: "MXN" });

  if (error) return { error: "No se pudo crear la cuenta" };
  refresh();
  return { ok: true, message: "Cuenta creada" };
}

export async function updateAccount(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("accounts")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: "No se pudo actualizar la cuenta" };
  refresh();
  return { ok: true, message: "Cuenta actualizada" };
}

export async function deleteAccount(id: string): Promise<ActionState> {
  const user = await requireUser();

  // Integridad entre bases: no se borra una cuenta (Supabase) que tenga
  // movimientos registrados en MongoDB.
  const db = await getDb();
  const used = await db
    .collection("transactions")
    .countDocuments({ userId: user.id, accountId: id }, { limit: 1 });
  if (used > 0) {
    return { error: "La cuenta tiene movimientos. Elimínalos o muévelos primero." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: "No se pudo eliminar la cuenta" };
  refresh();
  return { ok: true, message: "Cuenta eliminada" };
}
