import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { monthLabel, shiftMonth } from "@/lib/dates";

/** Navegación entre meses usando ?mes=YYYY-MM en la URL. */
export function MonthPicker({ month, basePath }: { month: string; basePath: string }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
      <Link
        href={`${basePath}?mes=${shiftMonth(month, -1)}`}
        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
        aria-label="Mes anterior"
      >
        <ChevronLeft />
      </Link>
      <span className="min-w-36 text-center text-sm font-medium">{monthLabel(month)}</span>
      <Link
        href={`${basePath}?mes=${shiftMonth(month, 1)}`}
        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
        aria-label="Mes siguiente"
      >
        <ChevronRight />
      </Link>
    </div>
  );
}
