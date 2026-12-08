import { NativeSelect } from "@/components/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Budget } from "@/lib/data/mongodb";
import type { Category } from "@/lib/types";

type Props = {
  categories: Pick<Category, "id" | "name">[];
  month: string;
  budget?: Budget;
};

export function BudgetFields({ categories, month, budget }: Props) {
  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="categoryId">Categoría de gasto</Label>
        <NativeSelect id="categoryId" name="categoryId" defaultValue={budget?.categoryId ?? ""} required>
          <option value="" disabled>
            Elige…
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
        {categories.length === 0 && (
          <p className="text-xs text-amber-400">Primero crea una categoría de gasto.</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="amount">Monto límite (MXN)</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            placeholder="0.00"
            defaultValue={budget?.amount}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="month">Mes</Label>
          <Input id="month" name="month" type="month" defaultValue={budget?.month ?? month} required />
        </div>
      </div>
    </>
  );
}
