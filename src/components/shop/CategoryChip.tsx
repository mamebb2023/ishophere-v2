import { createElement } from "react";

import { useLanguage } from "@/hooks/useLanguage";
import {
  categoryColor,
  categoryForeground,
  categoryIcon,
} from "@/lib/category-icons";
import { categoryName } from "@/lib/localize";
import type { ItemCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Compact category pill in the category's own color. */
export function CategoryChip({
  category,
  className,
}: {
  category: ItemCategory;
  className?: string;
}) {
  const { language } = useLanguage();
  const foreground = categoryForeground(category.color);

  return (
    <span
      className={cn(
        "inline-flex w-fit max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium sm:text-[11px]",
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
      <span className="truncate" dir="auto">
        {categoryName(category, language)}
      </span>
    </span>
  );
}
