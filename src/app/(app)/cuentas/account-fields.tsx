import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/native-select";
import { accountTypeLabels } from "@/lib/format";
import type { Account } from "@/lib/types";

export function AccountFields({ account }: { account?: Account }) {
  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="name">Nombre</Label>
        <Input
          id="name"
          name="name"
          placeholder="Ej. BBVA Débito"
          defaultValue={account?.name}
          maxLength={60}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="type">Tipo</Label>
          <NativeSelect id="type" name="type" defaultValue={account?.type ?? "debit"}>
            {Object.entries(accountTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="initial_balance">Saldo inicial (MXN)</Label>
          <Input
            id="initial_balance"
            name="initial_balance"
            type="number"
            step="0.01"
            inputMode="decimal"
            placeholder="0.00"
            defaultValue={account?.initial_balance ?? ""}
          />
        </div>
      </div>
    </>
  );
}
