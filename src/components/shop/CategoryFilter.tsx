import { Button } from "@/components/ui/button";
import { useDragScroll } from "@/hooks/useDragScroll";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";
import { categoryName } from "@/lib/localize";
import type { Category } from "@/lib/types";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

export function CategoryFilter({
  categories,
  selected,
  onSelect,
}: {
  categories: Category[];
  selected: string | null;
  onSelect: (categoryId: string | null) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const drag = useDragScroll(categoryScrollRef);

  return (
    <div
      ref={categoryScrollRef}
      onPointerDown={drag.onPointerDown}
      onClickCapture={drag.onClickCapture}
      onDragStart={(event) => event.preventDefault()}
      className="-mx-4 flex cursor-grab select-none gap-2 overflow-x-auto px-4 pb-1 active:cursor-grabbing scrollbar-none [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
    >
      <Button
        type="button"
        size="sm"
        variant={selected === null ? "default" : "outline"}
        className={cn("h-auto shrink-0 rounded-full px-3 py-1.5 max-sm:h-auto")}
        onClick={() => onSelect(null)}
      >
        {t("category.allItems")}
      </Button>
      {categories.map((category) => (
        <Button
          key={category.id}
          type="button"
          size="sm"
          variant={selected === category.id ? "default" : "outline"}
          className="h-auto shrink-0 rounded-full px-3 py-1.5 max-sm:h-auto"
          onClick={() => onSelect(category.id)}
        >
          <span dir="auto">{categoryName(category, language)}</span>
        </Button>
      ))}
    </div>
  );
}
