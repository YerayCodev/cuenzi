import { Wallet } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-svh flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
            <Wallet className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Cuenzi</h1>
            <p className="text-sm text-muted-foreground">
              Tus finanzas personales, claras y en orden.
            </p>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
