import { createElement } from "react";
import { Badge } from "@/components/ui/badge";
import {
  categoryColor,
  categoryForeground,
  categoryIcon,
} from "@/lib/category-icons";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";

export function FeaturedBadge({
  category,
  className,
}: {
  category: Pick<Category, "name" | "icon" | "color">;
  className?: string;
}) {
  const foreground = categoryForeground(category.color);

  return (
    <Badge
      className={cn(
        "pointer-events-none max-w-full border-transparent px-2 text-[10px] shadow-sm sm:px-2.5 sm:text-xs",
        className,
      )}
      style={{
        backgroundColor: categoryColor(category.color),
        color: foreground,
      }}
    >
      {createElement(categoryIcon(category.icon), {
        size: 12,
        color: foreground,
      })}
      <span className="truncate">{category.name}</span>
    </Badge>
  );
}
