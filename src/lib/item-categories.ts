import type { Item, ItemCategory } from "./types";

export type { ItemCategory };

/** Supabase select string for an item and all of its categories. */
export const ITEM_SELECT =
  "*, item_categories(position, category:categories(id, name, name_ar, name_am, slug, icon, color, sort_order))";

/** Inner-join variant used when filtering items by category. */
export const ITEM_SELECT_INNER =
  "*, item_categories!inner(position, category:categories!inner(id, name, name_ar, name_am, slug, icon, color, sort_order))";

/** Raw Supabase row before the nested category rows are flattened. */
export type RawItem = Item & {
  item_categories?: Array<{
    position: number | null;
    category: ItemCategory | null;
  }> | null;
};

/** Flatten `item_categories` into `item.categories` and keep `item.category` as the primary. */
export function normalizeItem(raw: RawItem): Item {
  const categories = (raw.item_categories ?? [])
    .filter(
      (row): row is { position: number | null; category: ItemCategory } =>
        Boolean(row.category),
    )
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((row) => row.category);

  const primary =
    categories.find((category) => category.id === raw.category_id) ??
    categories[0] ??
    null;

  return {
    ...raw,
    categories,
    category: primary,
  };
}
