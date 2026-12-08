import "server-only";
import type { Account, Category } from "@/lib/types";
import { getAccounts, getCategories } from "./supabase";
import { getTotalsByAccount } from "./mongodb";

/**
 * INTEGRACIÓN SQL + NoSQL
 *
 * Une los datos maestros de Supabase (cuentas y categorías) con los
 * movimientos de MongoDB usando los UUID guardados en cada documento.
 */

export async function getCatalogs(userId: string) {
  const [accounts, categories] = await Promise.all([
    getAccounts(userId),
    getCategories(userId),
  ]);
  return {
    accounts,
    categories,
    accountsById: new Map(accounts.map((a) => [a.id, a])),
    categoriesById: new Map(categories.map((c) => [c.id, c])),
  };
}

export type AccountWithBalance = Account & {
  income: number;
  expense: number;
  balance: number;
};

/** Saldo actual = saldo inicial (Supabase) + ingresos − gastos (MongoDB). */
export async function getAccountsWithBalance(
  userId: string,
  accounts?: Account[],
): Promise<AccountWithBalance[]> {
  const [list, totals] = await Promise.all([
    accounts ?? getAccounts(userId),
    getTotalsByAccount(userId),
  ]);

  return list.map((account) => {
    const t = totals.get(account.id) ?? { income: 0, expense: 0 };
    return {
      ...account,
      income: t.income,
      expense: t.expense,
      balance: account.initial_balance + t.income - t.expense,
    };
  });
}

/** Verifica que la cuenta y la categoría existan en Supabase y sean del usuario. */
export async function validateReferences(
  userId: string,
  ids: { accountId?: string; categoryId: string },
): Promise<{ category?: Category; error?: string }> {
  const { accountsById, categoriesById } = await getCatalogs(userId);

  if (ids.accountId && !accountsById.has(ids.accountId)) {
    return { error: "La cuenta seleccionada no existe" };
  }
  const category = categoriesById.get(ids.categoryId);
  if (!category) {
    return { error: "La categoría seleccionada no existe" };
  }
  return { category };
}
