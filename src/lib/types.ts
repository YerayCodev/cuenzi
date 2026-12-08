// Tipos compartidos de la aplicación.

// ---- Supabase (PostgreSQL) ----
export type AccountType = "cash" | "debit" | "credit" | "savings";
export type MovementType = "income" | "expense";

export type Account = {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  initial_balance: number;
  currency: "MXN";
  created_at: string;
};

export type Category = {
  id: string;
  user_id: string;
  name: string;
  type: MovementType;
  color: string;
  icon: string;
  created_at: string;
};

// Resultado estándar de una Server Action con formulario.
export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
};
