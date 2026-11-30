import {
  ITEM_SELECT,
  ITEM_SELECT_INNER,
  normalizeItem,
  type RawItem,
} from "@/lib/item-categories";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Category, Item } from "@/lib/types";

export async function fetchCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function fetchShopItems({
  category,
}: {
  category?: string | null;
}): Promise<Item[]> {
  if (!isSupabaseConfigured) return [];

  let query = supabase
    .from("items")
    .select(category ? ITEM_SELECT_INNER : ITEM_SELECT)
    .order("created_at", { ascending: false });

  if (category) {
    query = query.eq("item_categories.category.slug", category);
  }

  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as RawItem[]).map(normalizeItem);
}

export async function fetchItem(id: string): Promise<Item | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from("items")
    .select(ITEM_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizeItem(data as RawItem) : null;
}
