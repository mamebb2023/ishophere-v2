import { createElement } from "react";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/useLanguage";
import {
  categoryColor,
  categoryForeground,
  categoryIcon,
} from "@/lib/category-icons";
import { categoryName } from "@/lib/localize";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/types";

export function FeaturedBadge({
  category,
  className,
}: {
  category: Pick<
    Category,
    "name" | "name_ar" | "name_am" | "icon" | "color"
  >;
  className?: string;
}) {
  const { language } = useLanguage();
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
      <span className="truncate" dir="auto">
        {categoryName(category, language)}
      </span>
    </Badge>
  );
}
