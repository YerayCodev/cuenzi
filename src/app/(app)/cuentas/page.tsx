import type { Metadata } from "next";
import { Banknote, CreditCard, Landmark, Pencil, PiggyBank, Plus } from "lucide-react";
import { DeleteButton } from "@/components/delete-button";
import { FormDialog } from "@/components/form-dialog";
import { PageHeader } from "@/components/page-header";
import { SourceBadge } from "@/components/source-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getAccountsWithBalance } from "@/lib/data/integration";
import { accountTypeLabels, formatMXN } from "@/lib/format";
import type { AccountType } from "@/lib/types";
import { AccountFields } from "./account-fields";
import { createAccount, deleteAccount, updateAccount } from "./actions";

export const metadata: Metadata = { title: "Cuentas · Cuenzi" };

const typeIcons: Record<AccountType, typeof Banknote> = {
  cash: Banknote,
  debit: Landmark,
  credit: CreditCard,
  savings: PiggyBank,
};

export default async function CuentasPage() {
  const user = await requireUser();
  // Cuentas (Supabase) con su saldo calculado a partir de los movimientos (MongoDB).
  const accounts = await getAccountsWithBalance(user.id);

  return (
    <>
      <PageHeader title="Cuentas" description="Efectivo, tarjetas y ahorros donde guardas tu dinero.">
        <FormDialog
          title="Nueva cuenta"
          description="Se guardará en Supabase (tabla accounts)."
          submitLabel="Crear cuenta"
          action={createAccount}
          trigger={
            <Button>
              <Plus /> Nueva cuenta
            </Button>
          }
        >
          <AccountFields />
        </FormDialog>
      </PageHeader>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        Cuentas <SourceBadge source="supabase" /> · Saldo calculado con movimientos{" "}
        <SourceBadge source="mongodb" />
      </div>

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Aún no tienes cuentas. Crea la primera para empezar a registrar movimientos.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => {
            const Icon = typeIcons[account.type];
            return (
              <Card key={account.id}>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{account.name}</p>
                        <Badge variant="secondary" className="mt-1">
                          {accountTypeLabels[account.type]}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex">
                      <FormDialog
                        title="Editar cuenta"
                        submitLabel="Guardar cambios"
                        action={updateAccount.bind(null, account.id)}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label="Editar">
                            <Pencil className="text-muted-foreground" />
                          </Button>
                        }
                      >
                        <AccountFields account={account} />
                      </FormDialog>
                      <DeleteButton
                        title="Eliminar cuenta"
                        description={`Se eliminará "${account.name}". Esta acción no se puede deshacer.`}
                        action={deleteAccount.bind(null, account.id)}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Saldo actual</p>
                    <p
                      className={
                        "text-xl font-semibold tabular-nums " + (account.balance < 0 ? "text-red-400" : "")
                      }
                    >
                      {formatMXN(account.balance)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Inicial {formatMXN(account.initial_balance)} ·{" "}
                      <span className="text-primary">+{formatMXN(account.income)}</span> ·{" "}
                      <span className="text-red-400">−{formatMXN(account.expense)}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
