import { Database, Leaf } from "lucide-react";

/**
 * Etiqueta que indica de qué base de datos viene la información mostrada.
 * Sirve para demostrar en la interfaz la integración SQL + NoSQL.
 */
export function SourceBadge({ source }: { source: "supabase" | "mongodb" }) {
  const isSupabase = source === "supabase";
  const Icon = isSupabase ? Database : Leaf;

  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium " +
        (isSupabase
          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
          : "border-lime-500/25 bg-lime-500/10 text-lime-400")
      }
      title={
        isSupabase
          ? "Dato almacenado en Supabase (PostgreSQL)"
          : "Dato almacenado en MongoDB Atlas"
      }
    >
      <Icon className="size-3" />
      {isSupabase ? "Supabase · SQL" : "MongoDB · NoSQL"}
    </span>
  );
}
