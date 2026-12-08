// Utilidades de fechas. Las fechas de los movimientos se guardan en MongoDB
// como Date a medianoche UTC del día elegido ("YYYY-MM-DD").

const TZ = "America/Mexico_City";

/** Fecha de hoy en México como "YYYY-MM-DD". */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

/** Mes actual en México como "YYYY-MM". */
export function currentMonth() {
  return todayISO().slice(0, 7);
}

export function isMonth(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function isDay(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Rango [inicio, fin) de un mes "YYYY-MM" en UTC. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  return {
    start: new Date(Date.UTC(y, m - 1, 1)),
    end: new Date(Date.UTC(y, m, 1)),
  };
}

export function dayToDate(day: string) {
  return new Date(`${day}T00:00:00.000Z`);
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export function monthLabel(month: string) {
  const label = new Intl.DateTimeFormat("es-MX", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthRange(month).start);
  return label.charAt(0).toUpperCase() + label.slice(1);
}
