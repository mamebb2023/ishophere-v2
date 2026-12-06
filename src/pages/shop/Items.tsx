import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Package, PackageSearch, RefreshCw, Sliders } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ItemCard } from "@/components/shop/ItemCard";
import { SearchBar } from "@/components/ui/search-bar";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from "@/hooks/useLanguage";
import { usePagination } from "@/hooks/usePagination";
import { useSeo } from "@/hooks/useSeo";
import { useSettings } from "@/hooks/useSettings";
import {
  categoryColor,
  categoryForeground,
  categoryIcon,
} from "@/lib/category-icons";
import { getErrorMessage } from "@/lib/format";
import {
  categoryName,
  itemDescription,
  itemName,
} from "@/lib/localize";
import { cn } from "@/lib/utils";
import {
  ITEM_SELECT,
  normalizeItem,
  type RawItem,
} from "@/lib/item-categories";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Category, Item } from "@/lib/types";

type SortOption = "featured" | "newest" | "price-asc" | "price-desc";

const SEARCH_DEBOUNCE_MS = 300;

const OPTION_CLASS =
  "h-auto w-full shrink-0 justify-start rounded-full px-3 py-1.5 text-start";

function FilterSection({
  title,
  children,
  className = "flex flex-col gap-1",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <div className={className}>{children}</div>
    </div>
  );
}

type FilterPanelProps = {
  categories: Category[];
  selectedCategoryId: string | null;
  sort: SortOption;
  onCategoryChange: (id: string | null) => void;
  onSortChange: (sort: SortOption) => void;
  className?: string;
};

function FilterPanel({
  categories,
  selectedCategoryId,
  sort,
  onCategoryChange,
  onSortChange,
  className,
}: FilterPanelProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const sortButton = (value: SortOption, label: string) => (
    <Button
      type="button"
      size="sm"
      variant={sort === value ? "default" : "outline"}
      className={OPTION_CLASS}
      onClick={() => onSortChange(value)}
    >
      {label}
    </Button>
  );

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Sliders className="h-5 w-5 text-primary" />
        <CardTitle>{t("items.filter")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <FilterSection
          title={t("items.categories")}
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            onClick={() => onCategoryChange(null)}
            aria-pressed={selectedCategoryId === null}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              selectedCategoryId === null
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Package className="h-3.5 w-3.5 shrink-0" />
            {t("items.allItems")}
          </button>
          {categories.map((category) => {
            const color = categoryColor(category.color);
            const IconComponent = categoryIcon(category.icon);
            const selected = selectedCategoryId === category.id;
            const foreground = categoryForeground(category.color);

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onCategoryChange(category.id)}
                aria-pressed={selected}
                className={cn(
                  "inline-flex h-8 max-w-full shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  selected ? "shadow-sm" : "hover:brightness-95",
                )}
                style={
                  selected
                    ? {
                        backgroundColor: color,
                        borderColor: color,
                        color: foreground,
                      }
                    : {
                        backgroundColor: `${color}14`,
                        borderColor: `${color}33`,
                      }
                }
              >
                <IconComponent
                  size={14}
                  color={selected ? foreground : color}
                />
                <span className="truncate">
                  {categoryName(category, language)}
                </span>
              </button>
            );
          })}
        </FilterSection>

        <FilterSection title={t("items.sort")}>
          {sortButton("newest", t("items.newest"))}
          {sortButton("featured", t("items.featured"))}
        </FilterSection>

        <FilterSection title={t("items.price")}>
          {sortButton("price-desc", t("items.highToLow"))}
          {sortButton("price-asc", t("items.lowToHigh"))}
        </FilterSection>
      </CardContent>
    </Card>
  );
}

export function Items() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { settings } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const categoryParam = searchParams.get("category");
  const query = searchParams.get("q") ?? "";
  // Local input state so typing is instant; the URL (and filtering) updates after a pause.
  const [searchInput, setSearchInput] = useState(query);
  const sortParam =
    (searchParams.get("sort") as SortOption | null) ?? "featured";

  useSeo({
    title: t("items.seoTitle", { shop: settings.shop_name }),
    description: t("items.seoDescription", { shop: settings.shop_name }),
    path: "/items",
  });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [categoriesResult, itemsResult] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("items")
        .select(ITEM_SELECT)
        .eq("is_available", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    if (categoriesResult.error || itemsResult.error) {
      setError(
        getErrorMessage(
          categoriesResult.error || itemsResult.error,
          t("common.error"),
        ),
      );
    } else {
      setCategories((categoriesResult.data ?? []) as Category[]);
      setItems(((itemsResult.data ?? []) as RawItem[]).map(normalizeItem));
    }
    setLoading(false);
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedCategoryId = useMemo(() => {
    if (!categoryParam) return null;
    const bySlug = categories.find((cat) => cat.slug === categoryParam);
    if (bySlug) return bySlug.id;
    const byId = categories.find((cat) => cat.id === categoryParam);
    return byId ? byId.id : categoryParam;
  }, [categories, categoryParam]);

  function updateParams(updates: {
    q?: string;
    categoryId?: string | null;
    sort?: SortOption;
  }) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);

        if (updates.q !== undefined) {
          if (updates.q) next.set("q", updates.q);
          else next.delete("q");
        }

        if (updates.categoryId !== undefined) {
          if (updates.categoryId) {
            const matched = categories.find((c) => c.id === updates.categoryId);
            next.set("category", matched?.slug ?? updates.categoryId);
          } else {
            next.delete("category");
          }
        }

        if (updates.sort !== undefined) {
          if (updates.sort && updates.sort !== "featured") {
            next.set("sort", updates.sort);
          } else {
            next.delete("sort");
          }
        }

        return next;
      },
      { replace: true },
    );
  }

  useEffect(() => {
    if (searchInput === query) return;
    const timer = setTimeout(() => {
      updateParams({ q: searchInput });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const filteredItems = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matched = items.filter((item) => {
      if (
        selectedCategoryId &&
        !item.categories?.some((category) => category.id === selectedCategoryId)
      ) {
        return false;
      }
      if (!needle) return true;
      return (
        itemName(item, language).toLowerCase().includes(needle) ||
        (itemDescription(item, language) ?? "").toLowerCase().includes(needle) ||
        (item.categories ?? []).some((category) =>
          categoryName(category, language).toLowerCase().includes(needle),
        )
      );
    });

    if (sortParam === "price-asc") {
      return [...matched].sort((a, b) => a.price_cents - b.price_cents);
    }
    if (sortParam === "price-desc") {
      return [...matched].sort((a, b) => b.price_cents - a.price_cents);
    }
    if (sortParam === "newest") {
      return [...matched].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    }
    return matched;
  }, [items, selectedCategoryId, query, sortParam, language]);

  const { page, setPage, pageSize, setPageSize, totalPages, pageItems } =
    usePagination(filteredItems, {
      initialPageSize: 12,
      resetKey: `${query}|${categoryParam ?? ""}|${sortParam}`,
    });

  const activeCategoryName = useMemo(() => {
    if (!selectedCategoryId) return null;
    const category = categories.find((c) => c.id === selectedCategoryId);
    return category ? categoryName(category, language) : null;
  }, [categories, selectedCategoryId, language]);

  return (
    <div className="flex flex-col gap-6">
      {/* Title container */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Package className="h-5 w-5" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {activeCategoryName ?? t("items.allItems")}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {loading
            ? t("items.loading")
            : filteredItems.length === 1
              ? t("items.availableOne", { count: filteredItems.length })
              : t("items.availableOther", { count: filteredItems.length })}
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Desktop: filter sits left of the items, in its own container */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <FilterPanel
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            sort={sortParam}
            onCategoryChange={(id) => updateParams({ categoryId: id })}
            onSortChange={(sort) => updateParams({ sort })}
          />
        </aside>

        {/* Right column: search + results */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* Search row. `relative` anchors the mobile dropdown to this row only */}
          <div className="relative">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <SearchBar value={searchInput} onChange={setSearchInput} />
              </div>
              <Button
                type="button"
                variant={filterOpen ? "default" : "outline"}
                size="icon"
                className="shrink-0 lg:hidden"
                aria-label={t("items.toggleFilters")}
                aria-expanded={filterOpen}
                onClick={() => setFilterOpen((prev) => !prev)}
              >
                <Sliders className="h-4 w-4" />
              </Button>
            </div>

            {/* Mobile: absolute panel directly below the search row */}
            {filterOpen ? (
              <div className="absolute start-0 end-0 top-full z-30 mt-2 lg:hidden">
                <FilterPanel
                  className="shadow-lg"
                  categories={categories}
                  selectedCategoryId={selectedCategoryId}
                  sort={sortParam}
                  onCategoryChange={(id) => {
                    updateParams({ categoryId: id });
                    setFilterOpen(false);
                  }}
                  onSortChange={(sort) => {
                    updateParams({ sort });
                    setFilterOpen(false);
                  }}
                />
              </div>
            ) : null}
          </div>

          {/* Results */}
          <div className="flex flex-col gap-4">
            {error ? (
              <Alert variant="error" title={t("items.loadError")}>
                <p>{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => {
                    void load();
                  }}
                >
                  <RefreshCw />
                  {t("common.retry")}
                </Button>
              </Alert>
            ) : null}

            {loading ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={index}
                    className="overflow-hidden rounded-xl border sm:rounded-2xl"
                  >
                    <Skeleton className="aspect-square w-full rounded-none" />
                    <div className="space-y-2 p-3 sm:p-4">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-5 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {!loading && !error && filteredItems.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title={
                  items.length === 0
                    ? t("items.noItemsTitle")
                    : t("items.noMatchTitle")
                }
                description={
                  items.length === 0
                    ? t("items.noItemsDescription")
                    : t("items.noMatchDescription")
                }
                action={
                  items.length === 0 ? null : (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearchInput("");
                        setSearchParams({}, { replace: true });
                      }}
                    >
                      {t("items.clearFilters")}
                    </Button>
                  )
                }
              />
            ) : null}

            {!loading && filteredItems.length > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                  {pageItems.map((item, index) => (
                    <div
                      key={item.id}
                      className="flex animate-fade-up flex-col *:flex-1"
                      style={{
                        animationDelay: `${Math.min(index, 11) * 40}ms`,
                      }}
                    >
                      <ItemCard item={item} />
                    </div>
                  ))}
                </div>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  isLoading={loading}
                  showItemsPerPageSelector
                  itemsPerPage={pageSize}
                  onItemsPerPageChange={setPageSize}
                  itemsPerPageOptions={[12, 24, 36, 48]}
                />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
