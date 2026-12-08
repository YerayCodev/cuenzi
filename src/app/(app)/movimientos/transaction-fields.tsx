"use client";

import { useState } from "react";
import { NativeSelect } from "@/components/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/lib/data/mongodb";
import type { Account, Category, MovementType } from "@/lib/types";

type Props = {
  accounts: Pick<Account, "id" | "name">[];
  categories: Pick<Category, "id" | "name" | "type">[];
  today: string;
  transaction?: Transaction;
};

export function TransactionFields({ accounts, categories, today, transaction }: Props) {
  const [type, setType] = useState<MovementType>(transaction?.type ?? "expense");
  const options = categories.filter((c) => c.type === type);

  return (
    <>
      <input type="hidden" name="type" value={type} />
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        {(["expense", "income"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={cn(
              "rounded-md py-1.5 text-sm font-medium transition-colors",
              type === t
                ? t === "expense"
                  ? "bg-background text-red-400 shadow-sm"
                  : "bg-background text-primary shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t === "expense" ? "Gasto" : "Ingreso"}
          </button>
        ))}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="title">Concepto</Label>
        <Input
          id="title"
          name="title"
          placeholder={type === "expense" ? "Ej. Supermercado" : "Ej. Pago de nómina"}
          defaultValue={transaction?.title}
          maxLength={80}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="amount">Monto (MXN)</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            placeholder="0.00"
            defaultValue={transaction?.amount}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="date">Fecha</Label>
          <Input
            id="date"
            name="date"
            type="date"
            defaultValue={transaction?.date.slice(0, 10) ?? today}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="accountId">Cuenta</Label>
          <NativeSelect id="accountId" name="accountId" defaultValue={transaction?.accountId ?? ""} required>
            <option value="" disabled>
              Elige…
            </option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="categoryId">Categoría</Label>
          <NativeSelect
            key={type}
            id="categoryId"
            name="categoryId"
            defaultValue={transaction?.type === type ? transaction.categoryId : ""}
            required
          >
            <option value="" disabled>
              Elige…
            </option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {(accounts.length === 0 || options.length === 0) && (
        <p className="text-xs text-amber-400">
          Necesitas al menos una cuenta y una categoría de {type === "expense" ? "gasto" : "ingreso"}.
        </p>
      )}

      <div className="grid gap-2">
        <Label htmlFor="description">Descripción (opcional)</Label>
        <Input
          id="description"
          name="description"
          placeholder="Notas adicionales"
          defaultValue={transaction?.description}
          maxLength={300}
        />
      </div>
    </>
  );
}
