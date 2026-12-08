import type { Metadata } from "next";
import { CheckCircle2, LogOut, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../../(auth)/actions";

export const metadata: Metadata = { title: "Dashboard · Cuenzi" };

// Página temporal: confirma la sesión y la conexión con ambas bases.
// Se reemplazará por el dashboard real en la siguiente etapa.
export default async function DashboardPage() {
  const user = await requireUser();
  const [supabaseOk, mongoOk] = await Promise.all([
    checkSupabase(),
    checkMongo(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Hola 👋</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <form action={logout}>
          <Button type="submit" variant="outline">
            <LogOut />
            Cerrar sesión
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Estado de las conexiones</CardTitle>
          <CardDescription>Prueba en vivo desde el servidor.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <Status label="Supabase (PostgreSQL)" ok={supabaseOk} />
          <Status label="MongoDB Atlas" ok={mongoOk} />
        </CardContent>
      </Card>
    </main>
  );
}

async function checkSupabase() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("accounts").select("id").limit(1);
    return !error;
  } catch {
    return false;
  }
}

async function checkMongo() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

function Status({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border px-4 py-3">
      <span className="text-sm">{label}</span>
      {ok ? (
        <span className="flex items-center gap-1.5 text-sm text-primary">
          <CheckCircle2 className="size-4" /> Conectado
        </span>
      ) : (
        <span className="flex items-center gap-1.5 text-sm text-destructive">
          <XCircle className="size-4" /> Sin conexión
        </span>
      )}
    </div>
  );
}
