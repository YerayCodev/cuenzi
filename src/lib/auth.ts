import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
};

/**
 * Devuelve el usuario autenticado o redirige a /login.
 * Se llama en cada página y en cada Server Action antes de tocar los datos:
 * el id que regresa es el que se usa para filtrar en Supabase y en MongoDB.
 */
export async function requireUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) {
    redirect("/login");
  }

  return { id: claims.sub, email: String(claims.email ?? "") };
}
