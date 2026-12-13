import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Package, PackageX, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminToolbar } from "@/components/admin/AdminToolbar";
import { AdminListState } from "@/components/admin/AdminListState";
import { ItemImage } from "@/components/shop/ItemImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { usePagination } from "@/hooks/usePagination";
import { formatDate, formatListedTime, getErrorMessage } from "@/lib/format";
import {
  ITEM_SELECT,
  normalizeItem,
  type RawItem,
} from "@/lib/item-categories";
import { Price } from "@/components/ui/price";
import { deleteItemImage } from "@/lib/storage";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Item } from "@/lib/types";

function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Badge variant="destructive">Out of stock</Badge>;
  if (stock < 5) return <Badge variant="warning">{stock} left</Badge>;
  return <Badge variant="success">{stock} in stock</Badge>;
}

function ItemRow({
  item,
  variant,
  busyId,
  onRemove,
  onDelete,
}: {
  item: Item;
  variant: "table" | "card";
  busyId: string | null;
  onRemove: (item: Item) => void;
  onDelete: (item: Item) => void;
}) {
  const actions = (
    <>
      <Button asChild variant="ghost" size="icon-sm">
        <Link
          to={`/admin/items/${item.id}/edit`}
          aria-label={`Edit ${item.name}`}
        >
          <Pencil />
        </Link>
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove ${item.name} from shop`}
        disabled={busyId === item.id || item.stock === 0}
        onClick={() => void onRemove(item)}
      >
        <PackageX />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-destructive hover:text-destructive"
        aria-label={`Delete ${item.name}`}
        disabled={busyId === item.id}
        onClick={() => void onDelete(item)}
      >
        <Trash2 />
      </Button>
    </>
  );

  if (variant === "table") {
    return (
      <tr key={item.id} className="hover:bg-muted/30">
        <td className="px-4 py-3">
          <div className="flex items-center gap-3">
            <ItemImage
              src={item.image_url}
              alt={item.name}
              size="h-11 w-11"
              icon={Package}
              className="shrink-0"
            />
            <div className="min-w-0">
              <p className="max-w-64 truncate font-semibold">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {item.is_available ? "Visible" : "Hidden"}
              </p>
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-muted-foreground">
          {item.categories?.map((category) => category.name).join(", ") || "—"}
        </td>
        <td className="px-4 py-3 font-semibold">
          <Price cents={item.price_cents} />
        </td>
        <td className="px-4 py-3">
          <StockBadge stock={item.stock} />
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
          <span title={formatDate(item.created_at)}>
            {formatListedTime(item.created_at)}
          </span>
        </td>
        <td className="px-4 py-3">
          <div className="flex justify-end gap-1">{actions}</div>
        </td>
      </tr>
    );
  }

  return (
    <Card key={item.id}>
      <CardContent className="flex gap-3 p-3">
        <ItemImage
          src={item.image_url}
          alt={item.name}
          size="h-16 w-16"
          icon={Package}
          className="shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="line-clamp-1 text-sm font-semibold">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {item.categories?.map((category) => category.name).join(", ") ||
                  "No category"}
              </p>
            </div>
            <span className="shrink-0 text-sm font-bold">
              <Price cents={item.price_cents} />
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <StockBadge stock={item.stock} />
            <span
              className="text-xs text-muted-foreground"
              title={formatDate(item.created_at)}
            >
              {formatListedTime(item.created_at)}
            </span>
            <div className="flex gap-1">{actions}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from("items")
      .select(ITEM_SELECT)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(getErrorMessage(fetchError));
    } else {
      setItems(((data ?? []) as RawItem[]).map(normalizeItem));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(needle) ||
        (item.categories ?? []).some((category) =>
          category.name.toLowerCase().includes(needle),
        ),
    );
  }, [items, query]);

  const { page, setPage, pageSize, setPageSize, totalPages, pageItems } =
    usePagination(filtered, {
      initialPageSize: 10,
      resetKey: query,
    });

  async function handleRemoveFromShop(item: Item) {
    setBusyId(item.id);
    try {
      const { error: updateError } = await supabase
        .from("items")
        .update({ stock: 0 })
        .eq("id", item.id);
      if (updateError) throw updateError;
      toast.success(`${item.name} removed from the shop`);
      await load();
    } catch (updateError) {
      toast.error(getErrorMessage(updateError));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: Item) {
    const confirmed = window.confirm(
      `Delete "${item.name}" permanently? Items with order history cannot be deleted.`,
    );
    if (!confirmed) return;

    setBusyId(item.id);
    try {
      const { error: deleteError } = await supabase
        .from("items")
        .delete()
        .eq("id", item.id);
      if (deleteError) throw deleteError;
      void deleteItemImage(item.image_url).catch(() => {});
      toast.success(`${item.name} deleted`);
      await load();
    } catch (deleteError) {
      toast.error(
        `${getErrorMessage(deleteError)} — if this item has orders, set stock to 0 instead.`,
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <AdminPageHeader
        icon={Package}
        title="Items"
        description="Add products, update stock, and control availability."
        action={
          <Button asChild>
            <Link to="/admin/items/new">
              <Plus />
              Add item
            </Link>
          </Button>
        }
      />

      <AdminToolbar
        query={query}
        onQueryChange={(value) => setQuery(value)}
        onRefresh={() => void load()}
        count={filtered.length}
        label="item"
        placeholder="Search items…"
      />

      <AdminListState
        loading={loading}
        error={error}
        empty={filtered.length === 0}
        emptyTitle={items.length === 0 ? "No items yet" : "No matching items"}
        emptyDescription={
          items.length === 0
            ? "Add your first product to start selling."
            : "Try a different search term."
        }
        emptyAction={
          items.length === 0 ? (
            <Button asChild>
              <Link to="/admin/items/new">
                <Plus />
                Add item
              </Link>
            </Button>
          ) : null
        }
        icon={Package}
        skeletonCount={5}
        skeletonHeight="h-16"
      />
      {!loading && !error && filtered.length > 0 ? (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50 text-left">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Item</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Price</th>
                    <th className="px-4 py-3 font-semibold">Stock</th>
                    <th className="px-4 py-3 font-semibold">Listed</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pageItems.map((item) => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      variant="table"
                      busyId={busyId}
                      onRemove={handleRemoveFromShop}
                      onDelete={handleDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-3 md:hidden">
            {pageItems.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                variant="card"
                busyId={busyId}
                onRemove={handleRemoveFromShop}
                onDelete={handleDelete}
              />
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
            itemsPerPageOptions={[10, 20, 50]}
          />
        </>
      ) : null}
    </div>
  );
}
