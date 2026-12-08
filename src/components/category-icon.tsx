import {
  Briefcase,
  Car,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  PiggyBank,
  Plane,
  Shirt,
  ShoppingCart,
  Smartphone,
  Tag,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

// Íconos disponibles para las categorías. En Supabase se guarda la clave (texto).
export const categoryIcons: Record<string, LucideIcon> = {
  tag: Tag,
  "shopping-cart": ShoppingCart,
  utensils: Utensils,
  car: Car,
  home: Home,
  zap: Zap,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  "gamepad-2": Gamepad2,
  plane: Plane,
  shirt: Shirt,
  smartphone: Smartphone,
  gift: Gift,
  briefcase: Briefcase,
  wallet: Wallet,
  "piggy-bank": PiggyBank,
};

export const categoryColors = [
  "#22c55e",
  "#14b8a6",
  "#0ea5e9",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#64748b",
];

export function CategoryIcon({
  icon,
  color,
  className = "size-8",
}: {
  icon: string;
  color: string;
  className?: string;
}) {
  const Icon = categoryIcons[icon] ?? Tag;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg ${className}`}
      style={{ backgroundColor: `${color}26`, color }}
    >
      <Icon className="size-4" />
    </span>
  );
}
