import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Account, Category } from "@/lib/types";

// Consultas de lectura a Supabase. RLS garantiza que solo regresen
// las filas del usuario autenticado; además filtramos por user_id.

export async function getAccounts(userId: string): Promise<Account[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Error al consultar cuentas: ${error.message}`);
  return (data ?? []).map((a) => ({ ...a, initial_balance: Number(a.initial_balance) }));
}

export async function getCategories(userId: string): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", userId)
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error(`Error al consultar categorías: ${error.message}`);
  return data ?? [];
}
