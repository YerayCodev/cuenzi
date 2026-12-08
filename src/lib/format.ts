import type { AccountType, MovementType } from "./types";

const mxn = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

export function formatMXN(value: number) {
  return mxn.format(value);
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export const accountTypeLabels: Record<AccountType, string> = {
  cash: "Efectivo",
  debit: "Débito",
  credit: "Crédito",
  savings: "Ahorro",
};

export const movementTypeLabels: Record<MovementType, string> = {
  income: "Ingreso",
  expense: "Gasto",
};
