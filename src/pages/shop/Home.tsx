import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Flame,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { ItemCard } from "@/components/shop/ItemCard";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchBar } from "@/components/ui/search-bar";
import { useDragScroll } from "@/hooks/useDragScroll";
import { useLanguage } from "@/hooks/useLanguage";
import { useSeo } from "@/hooks/useSeo";
import { useSettings } from "@/hooks/useSettings";
import { getErrorMessage } from "@/lib/format";
import { categoryName } from "@/lib/localize";
import {
  ITEM_SELECT,
  normalizeItem,
  type RawItem,
} from "@/lib/item-categories";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  categoryColor,
  categoryForeground,
  categoryIcon,
} from "@/lib/category-icons";
import type { Category, Item } from "@/lib/types";

export function Home() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { settings } = useSettings();
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const drag = useDragScroll(categoryScrollRef);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [clientWidth, setClientWidth] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>(
    {},
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [itemsError, setItemsError] = useState<string | null>(null);

  useSeo({
    title: t("home.seoTitle", { shop: settings.shop_name }),
    description: t("home.seoDescription", { shop: settings.shop_name }),
    path: "/",
  });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setCategoriesError(null);
    setItemsError(null);
    const [categoriesResult, itemsResult, countsResult] = await Promise.all([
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
        .order("created_at", { ascending: false })
        .limit(12),
      supabase
        .from("items")
        .select("item_categories(category_id)")
        .eq("is_available", true),
    ]);

    // The category cards show item counts, so a failed count query counts as a
    // failed category list rather than silently showing "0 items".
    const categoriesFailure = categoriesResult.error ?? countsResult.error;
    if (categoriesFailure) {
      setCategoriesError(getErrorMessage(categoriesFailure, t("common.error")));
    } else {
      setCategories((categoriesResult.data ?? []) as Category[]);
      const counts: Record<string, number> = {};
      for (const row of countsResult.data ?? []) {
        for (const link of row.item_categories ?? []) {
          if (link.category_id) {
            counts[link.category_id] = (counts[link.category_id] ?? 0) + 1;
          }
        }
      }
      setCategoryCounts(counts);
    }
    if (itemsResult.error) {
      setItemsError(getErrorMessage(itemsResult.error, t("common.error")));
    } else {
      setItems(((itemsResult.data ?? []) as RawItem[]).map(normalizeItem));
    }
    setLoading(false);
  }, [t]);

  const handleCategoryScroll = useCallback(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    setScrollLeft(el.scrollLeft);
    setScrollWidth(el.scrollWidth);
    setClientWidth(el.clientWidth);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    handleCategoryScroll();
  }, [categories.length, handleCategoryScroll]);

  useEffect(() => {
    window.addEventListener("resize", handleCategoryScroll);
    return () => window.removeEventListener("resize", handleCategoryScroll);
  }, [handleCategoryScroll]);

  const featuredItems = items.slice(0, 12);

  return (
    <div className="flex flex-1 flex-col gap-10 sm:gap-14">
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-2 px-5 py-6 text-white shadow-lg lg:rounded-3xl lg:px-12 lg:py-12">
        {/* Logo below the gradient: revealed as the panel fades to transparent */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0"
        >
          <img src="/logo.png" alt="" className="h-full w-auto max-w-none" />
        </div>

        {/* Secondary brown fading out over the logo */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(90deg,var(--brand-2)_0%,var(--brand-2)_55%,transparent_75%)]"
        />

        <div className="relative z-10 max-w-xl animate-fade-up">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-medium lg:px-3 lg:py-1 lg:text-sm">
            <MapPin className="h-3.5 w-3.5 text-brand-accent" />
            {t("home.heroBadge")}
          </p>
          <h1 className="mt-3.5 max-w-xl text-balance text-3xl font-bold leading-[1.06] tracking-tight [text-shadow:0_1px_3px_rgba(36,26,20,0.35)] lg:mt-5 lg:text-6xl">
            {t("home.heroTitle", { shop: settings.shop_name })}
          </h1>
          <p className="mt-3.5 max-w-md text-sm leading-relaxed text-white/85 [text-shadow:0_1px_2px_rgba(36,26,20,0.3)] lg:mt-5 lg:text-lg">
            {t("home.heroSubtitle")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-8">
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="h-9 px-3 text-xs font-bold shadow-sm max-sm:h-9 lg:h-12 lg:px-6 lg:text-base"
            >
              <Link to="/items">
                {t("home.shopAllItems")}
                <ArrowRight className="rtl:-scale-x-100" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-9 border-white/30 bg-white/10 px-3 text-xs text-white hover:bg-white/20 hover:text-white max-sm:h-9 lg:h-12 lg:px-6 lg:text-base"
            >
              <a href="#categories">{t("home.browseCategories")}</a>
            </Button>
          </div>
        </div>
      </section>

      {/* Categories */}
      {loading || categoriesError || categories.length > 0 ? (
        <section id="categories" className="-my-2 scroll-mt-24 sm:-my-3">
          <h2 className="sr-only">{t("home.shopByCategory")}</h2>

          {loading ? (
            <div className="mx-auto flex max-w-5xl justify-center-safe gap-3 overflow-x-auto pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden sm:gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="aspect-square w-[calc(50%-0.375rem)] shrink-0 rounded-xl sm:w-48 lg:w-56"
                />
              ))}
            </div>
          ) : categoriesError ? (
            <Alert variant="error" title={t("home.categoriesError")}>
              <p>{categoriesError}</p>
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
          ) : (
            <div className="relative overflow-hidden mx-auto max-w-5xl">
              {scrollLeft > 0 && (
                <div
                  aria-hidden
                  className="absolute inset-y-0 start-0 w-8 bg-linear-to-r from-background via-background to-transparent pointer-events-none z-10 rtl:bg-linear-to-l sm:w-10"
                />
              )}
              {scrollLeft + clientWidth < scrollWidth && (
                <div
                  aria-hidden
                  className="absolute inset-y-0 end-0 w-8 bg-linear-to-l from-background via-background to-transparent pointer-events-none z-10 rtl:bg-linear-to-r sm:w-10"
                />
              )}
              <div
                ref={categoryScrollRef}
                onPointerDown={drag.onPointerDown}
                onClickCapture={drag.onClickCapture}
                onDragStart={(event) => event.preventDefault()}
                onScroll={handleCategoryScroll}
                className="mx-auto flex max-w-5xl cursor-grab justify-center-safe gap-3 overflow-x-auto pb-1 select-none active:cursor-grabbing scrollbar-none [&::-webkit-scrollbar]:hidden sm:px-6 sm:gap-4"
              >
                {categories.map((category, index) => {
                  const count = categoryCounts[category.id] ?? 0;
                  const color = categoryColor(category.color);
                  const IconComponent = categoryIcon(category.icon);
                  return (
                    <Link
                      key={category.id}
                      to={`/items?category=${encodeURIComponent(category.slug)}`}
                      className="group relative flex aspect-[1] w-[calc(50%-0.375rem)] shrink-0 flex-col justify-between overflow-hidden rounded-xl border p-3 shadow-sm animate-fade-up transition-[border-color,box-shadow] duration-200 ease-out hover:shadow-md active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-48 sm:p-4 lg:w-56"
                      style={{
                        backgroundColor: `${color}14`,
                        borderColor: `${color}33`,
                        animationDelay: `${index * 60}ms`,
                      }}
                    >
                      <div className="flex items-start justify-between">
                        <span
                          className="flex h-12 w-12 items-center justify-center rounded-xl shadow-sm transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-6 motion-reduce:group-hover:transform-none sm:h-14 sm:w-14"
                          style={{ backgroundColor: color }}
                        >
                          <IconComponent
                            size={24}
                            color={categoryForeground(category.color)}
                          />
                        </span>
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-foreground shadow-sm transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden
                        >
                          <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
                        </span>
                      </div>

                      <div className="min-w-0">
                        <span className="block text-balance wrap-break-word text-base font-bold leading-snug tracking-tight sm:text-lg">
                          {categoryName(category, language)}
                        </span>
                        <Badge className="mt-2 border-transparent bg-white px-2 py-0.5 text-[11px] text-foreground shadow-sm">
                          {count === 1
                            ? t("home.itemCountOne", { count })
                            : t("home.itemCountOther", { count })}
                        </Badge>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      ) : null}

      {/* Featured products */}
      {loading || itemsError || featuredItems.length > 0 ? (
        <section className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:h-12 sm:w-12">
                <Flame className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {t("home.popularPicks")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("home.popularPicksSubtitle")}
                </p>
              </div>
            </div>
            <div className="hidden md:flex">
              <Button asChild variant="outline" size="sm">
                <Link to="/items">
                  {t("home.browseAllItems")}
                  <ArrowRight className="rotate-[-45deg] rtl:-scale-x-100" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Mobile search bar with All button beside it */}
          <div className="flex md:hidden gap-2 w-full">
            <SearchBar className="flex-1" />
            <Button asChild variant="outline" size="sm">
              <Link to="/items">
                {t("home.all")}
                <ArrowRight className="rotate-[-45deg] rtl:-scale-x-100" />
              </Link>
            </Button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {Array.from({ length: 12 }).map((_, index) => (
                <div
                  key={index}
                  className={`overflow-hidden rounded-xl border sm:rounded-2xl${index >= 6 ? " max-lg:hidden" : ""}`}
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
          ) : itemsError ? (
            <Alert variant="error" title={t("home.itemsError")}>
              <p>{itemsError}</p>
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
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {featuredItems.map((item, index) => (
                <div
                  key={item.id}
                  className={`flex animate-fade-up flex-col *:flex-1${index >= 6 ? " max-lg:hidden" : ""}`}
                  style={{ animationDelay: `${Math.min(index, 7) * 50}ms` }}
                >
                  <ItemCard item={item} />
                </div>
              ))}
            </div>
          )}

          {/* Browse all items at the end of Popular picks (desktop + mobile, centered) */}
          <div className="mt-8 flex justify-center">
            <Button asChild variant="outline" size="sm">
              <Link to="/items">
                {t("home.browseAllItems")}
                <ArrowRight className="rtl:-scale-x-100" />
              </Link>
            </Button>
          </div>
        </section>
      ) : null}

      {/* How shopping works: one band, divided, not three separate cards */}
      <section className="overflow-hidden rounded-3xl border bg-muted/40">
        <div className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            {
              icon: Truck,
              title: t("home.perkDeliveryTitle"),
              text: t("home.perkDeliveryText"),
            },
            {
              icon: ShieldCheck,
              title: t("home.perkPricesTitle"),
              text: t("home.perkPricesText"),
            },
            {
              icon: CheckCircle2,
              title: t("home.perkPaymentTitle"),
              text: t("home.perkPaymentText"),
            },
          ].map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="group flex items-start gap-4 p-6 transition-colors duration-200 hover:bg-muted sm:p-8 md:flex-col lg:flex-row"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-transform duration-200 ease-out group-hover:scale-110 group-hover:-rotate-6 motion-reduce:group-hover:transform-none">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-base font-semibold">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Closing call to action, pinned directly above the footer */}
      <section className="mx-auto mt-auto flex w-full max-w-6xl flex-col items-start justify-between gap-5 rounded-t-3xl bg-foreground px-6 py-6 text-background sm:w-[calc(100%-3rem)] sm:flex-row sm:items-center sm:px-12 sm:py-10">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t("home.readyTitle")}
          </h2>
          <p className="mt-2 max-w-md text-sm text-background/70">
            {t("home.readySubtitle")}
          </p>
        </div>
        <Button
          asChild
          size="lg"
          variant="secondary"
          className="h-9 px-3 text-xs font-bold max-sm:h-9 lg:h-12 lg:px-6 lg:text-base"
        >
          <Link to="/items">
            {t("home.startShopping")}
            <ArrowRight className="rtl:-scale-x-100" />
          </Link>
        </Button>
      </section>
    </div>
  );
}
