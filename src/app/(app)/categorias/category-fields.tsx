"use client";

import { useState } from "react";
import { categoryColors, categoryIcons } from "@/components/category-icon";
import { NativeSelect } from "@/components/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";

export function CategoryFields({ category }: { category?: Category }) {
  const [color, setColor] = useState(category?.color ?? categoryColors[0]);
  const [icon, setIcon] = useState(category?.icon ?? "tag");

  return (
    <>
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="grid gap-2">
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            name="name"
            placeholder="Ej. Comida"
            defaultValue={category?.name}
            maxLength={40}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="type">Tipo</Label>
          <NativeSelect id="type" name="type" defaultValue={category?.type ?? "expense"}>
            <option value="expense">Gasto</option>
            <option value="income">Ingreso</option>
          </NativeSelect>
        </div>
      </div>

      <div className="grid gap-2">
        <Label>Color</Label>
        <input type="hidden" name="color" value={color} />
        <div className="flex flex-wrap gap-2">
          {categoryColors.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Color ${c}`}
              className={cn(
                "size-7 rounded-full ring-offset-2 ring-offset-popover transition",
                color === c && "ring-2 ring-foreground",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-2">
        <Label>Ícono</Label>
        <input type="hidden" name="icon" value={icon} />
        <div className="grid grid-cols-8 gap-1.5">
          {Object.entries(categoryIcons).map(([key, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setIcon(key)}
              aria-label={key}
              className={cn(
                "flex aspect-square items-center justify-center rounded-lg border transition-colors",
                icon === key
                  ? "border-transparent"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
              style={icon === key ? { backgroundColor: `${color}26`, color } : undefined}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
