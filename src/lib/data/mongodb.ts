import "server-only";
import { ObjectId, type Filter, type WithId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { monthRange } from "@/lib/dates";
import type { MovementType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Documentos tal como se guardan en MongoDB Atlas.
// accountId y categoryId son los UUID de las tablas de Supabase.
// MongoDB genera el _id (ObjectId) al insertar.
// ---------------------------------------------------------------------------
export type TransactionDoc = {
  userId: string;
  accountId: string;
  categoryId: string;
  title: string;
  description: string;
  type: MovementType;
  amount: number;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type BudgetDoc = {
  userId: string;
  categoryId: string;
  amount: number;
  month: string; // YYYY-MM
  createdAt: Date;
  updatedAt: Date;
};

// Versiones serializables (para pasar a componentes de cliente).
export type Transaction = Omit<TransactionDoc, "date" | "createdAt" | "updatedAt"> & {
  id: string;
  date: string;
};

export type Budget = Omit<BudgetDoc, "createdAt" | "updatedAt"> & { id: string };

export async function transactionsCollection() {
  return (await getDb()).collection<TransactionDoc>("transactions");
}

export async function budgetsCollection() {
  return (await getDb()).collection<BudgetDoc>("budgets");
}

function toTransaction(doc: WithId<TransactionDoc>): Transaction {
  return {
    id: doc._id.toHexString(),
    userId: doc.userId,
    accountId: doc.accountId,
    categoryId: doc.categoryId,
    title: doc.title,
    description: doc.description,
    type: doc.type,
    amount: doc.amount,
    date: doc.date.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Movimientos
// ---------------------------------------------------------------------------
export type TransactionFilters = {
  from?: Date;
  to?: Date; // exclusivo
  categoryId?: string;
  type?: MovementType;
};

export async function getTransactions(
  userId: string,
  filters: TransactionFilters = {},
  limit = 500,
): Promise<Transaction[]> {
  const query: Filter<TransactionDoc> = { userId };
  if (filters.from || filters.to) {
    query.date = {
      ...(filters.from && { $gte: filters.from }),
      ...(filters.to && { $lt: filters.to }),
    };
  }
  if (filters.categoryId) query.categoryId = filters.categoryId;
  if (filters.type) query.type = filters.type;

  const col = await transactionsCollection();
  const docs = await col.find(query).sort({ date: -1, createdAt: -1 }).limit(limit).toArray();
  return docs.map(toTransaction);
}

/** Ingresos y gastos por cuenta (todo el historial). Clave: accountId. */
export async function getTotalsByAccount(userId: string) {
  const col = await transactionsCollection();
  const rows = await col
    .aggregate<{ _id: { accountId: string; type: MovementType }; total: number }>([
      { $match: { userId } },
      { $group: { _id: { accountId: "$accountId", type: "$type" }, total: { $sum: "$amount" } } },
    ])
    .toArray();

  const result = new Map<string, { income: number; expense: number }>();
  for (const row of rows) {
    const entry = result.get(row._id.accountId) ?? { income: 0, expense: 0 };
    entry[row._id.type] += row.total;
    result.set(row._id.accountId, entry);
  }
  return result;
}

/** Total de ingresos y gastos dentro de un mes. */
export async function getMonthTotals(userId: string, month: string) {
  const { start, end } = monthRange(month);
  const col = await transactionsCollection();
  const rows = await col
    .aggregate<{ _id: MovementType; total: number; count: number }>([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ])
    .toArray();

  const income = rows.find((r) => r._id === "income");
  const expense = rows.find((r) => r._id === "expense");
  return {
    income: income?.total ?? 0,
    expense: expense?.total ?? 0,
    count: (income?.count ?? 0) + (expense?.count ?? 0),
  };
}

/** Gasto por categoría dentro de un mes. Clave: categoryId. */
export async function getExpensesByCategory(userId: string, month: string) {
  const { start, end } = monthRange(month);
  const col = await transactionsCollection();
  const rows = await col
    .aggregate<{ _id: string; total: number }>([
      { $match: { userId, type: "expense", date: { $gte: start, $lt: end } } },
      { $group: { _id: "$categoryId", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ])
    .toArray();
  return new Map(rows.map((r) => [r._id, r.total]));
}

// ---------------------------------------------------------------------------
// Presupuestos
// ---------------------------------------------------------------------------
export async function getBudgets(userId: string, month: string): Promise<Budget[]> {
  const col = await budgetsCollection();
  const docs = await col.find({ userId, month }).sort({ amount: -1 }).toArray();
  return docs.map((d) => ({
    id: d._id.toHexString(),
    userId: d.userId,
    categoryId: d.categoryId,
    amount: d.amount,
    month: d.month,
  }));
}

export function toObjectId(id: string) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}
