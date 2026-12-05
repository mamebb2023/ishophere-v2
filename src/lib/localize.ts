import type { AppLanguage } from "./languages";
import type { Category } from "./types";

type LocalizableCategory = Pick<
  Category,
  "name" | "name_ar" | "name_am"
>;

type LocalizableItem = {
  name: string;
  name_ar?: string | null;
  name_am?: string | null;
  description?: string | null;
  description_ar?: string | null;
  description_am?: string | null;
};

function clean(value: string | null | undefined): string {
  return (value ?? "").trim();
}

/** Pick the active translation and fall back to English when it is blank. */
export function pickLocalized(
  language: AppLanguage,
  english: string | null | undefined,
  arabic: string | null | undefined,
  amharic: string | null | undefined,
): string {
  if (language === "ar") return clean(arabic) || clean(english);
  if (language === "am") return clean(amharic) || clean(english);
  return clean(english);
}

export function categoryName(
  category: LocalizableCategory,
  language: AppLanguage,
): string {
  return pickLocalized(
    language,
    category.name,
    category.name_ar,
    category.name_am,
  );
}

export function itemName(item: LocalizableItem, language: AppLanguage): string {
  return pickLocalized(language, item.name, item.name_ar, item.name_am);
}

export function itemDescription(
  item: LocalizableItem,
  language: AppLanguage,
): string | null {
  const value = pickLocalized(
    language,
    item.description,
    item.description_ar,
    item.description_am,
  );
  return value || null;
}

/** First eight characters of an order id, matching the database display. */
export function shortOrderId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}
