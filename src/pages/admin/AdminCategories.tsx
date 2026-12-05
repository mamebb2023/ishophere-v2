import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  FolderTree,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";

import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { IconSelect } from "@/components/admin/IconSelect";
import { ColorPicker } from "@/components/admin/ColorPicker";
import { getErrorMessage } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  categoryColor,
  categoryForeground,
  categoryIcon,
} from "@/lib/category-icons";
import {
  isReservedCategory,
  reservedCategoryNotice,
} from "@/lib/category-keywords";
import type { Category } from "@/lib/types";

export function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [nameAm, setNameAm] = useState("");
  const [icon, setIcon] = useState("FolderTree");
  const [color, setColor] = useState("#1e5b3a");
  const [sortOrder, setSortOrder] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: fetchError } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (fetchError) {
      setError(getErrorMessage(fetchError));
    } else {
      setCategories((data ?? []) as Category[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setName("");
    setNameAr("");
    setNameAm("");
    setIcon("FolderTree");
    setColor("#1e5b3a");
    setSortOrder(0);
    setEditingId(null);
  }

  function openCreateDialog() {
    resetForm();
    setDialogOpen(true);
  }

  function startEdit(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setNameAr(category.name_ar ?? "");
    setNameAm(category.name_am ?? "");
    setIcon(category.icon || "FolderTree");
    setColor(category.color || "#1e5b3a");
    setSortOrder(category.sort_order);
    setDialogOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error("Category name must be at least 2 characters");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: trimmed,
        name_ar: nameAr.trim() || null,
        name_am: nameAm.trim() || null,
        slug: slugify(trimmed),
        icon,
        color,
        sort_order: sortOrder,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("categories")
          .update(payload)
          .eq("id", editingId);

        if (updateError) throw updateError;
        toast.success("Category updated");
      } else {
        const { error: insertError } = await supabase
          .from("categories")
          .insert(payload);

        if (insertError) throw insertError;
        toast.success("Category created");
      }

      resetForm();
      setDialogOpen(false);
      await load();
    } catch (submitError) {
      toast.error(getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category: Category) {
    const confirmed = window.confirm(
      `Delete "${category.name}"? Items in this category will become uncategorized.`,
    );
    if (!confirmed) return;

    setBusyId(category.id);

    try {
      const { error: deleteError } = await supabase
        .from("categories")
        .delete()
        .eq("id", category.id);

      if (deleteError) throw deleteError;

      toast.success(`${category.name} deleted`);
      if (editingId === category.id) resetForm();
      await load();
    } catch (deleteError) {
      toast.error(getErrorMessage(deleteError));
    } finally {
      setBusyId(null);
    }
  }

  const slugPreview = name.trim() ? slugify(name) : "category-slug";
  const reservedNotice = isReservedCategory({ name })
    ? reservedCategoryNotice()
    : null;

  return (
    <div>
      <AdminPageHeader
        icon={FolderTree}
        title="Categories"
        description="Group items so customers can browse quickly."
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw />
              Refresh
            </Button>
            <Button size="sm" onClick={openCreateDialog}>
              <Plus />
              Add category
            </Button>
          </div>
        }
      />

      {error && (
        <Alert
          variant="error"
          title="Could not load categories"
          className="mb-4"
        >
          <p>{error}</p>
        </Alert>
      )}

      <div>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No categories yet"
            description="Create a category to organize your items."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="divide-y">
              {categories.map((category) => {
                const IconComponent = categoryIcon(category.icon);
                return (
                  <div
                    key={category.id}
                    className="flex items-center gap-3 p-4"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: categoryColor(category.color) }}
                    >
                      <IconComponent
                        size={18}
                        color={categoryForeground(category.color)}
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {category.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        /{category.slug} · order {category.sort_order}
                      </p>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${category.name}`}
                      onClick={() => startEdit(category)}
                    >
                      <Pencil />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:text-destructive"
                      aria-label={`Delete ${category.name}`}
                      disabled={busyId === category.id}
                      onClick={() => void handleDelete(category)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit category" : "Add category"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update this category name, icon, color, and display order."
                : "Create a category to organize your items."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="category-name">Name</Label>
              <Input
                id="category-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Bakery"
                maxLength={80}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Slug: <span className="font-mono">{slugPreview}</span>
              </p>
              {reservedNotice ? (
                <p className="flex items-start gap-1.5 rounded-lg bg-muted px-2.5 py-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{reservedNotice}</span>
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="category-name-ar">Name (Arabic)</Label>
              <Input
                id="category-name-ar"
                value={nameAr}
                onChange={(event) => setNameAr(event.target.value)}
                placeholder="Arabic name"
                maxLength={80}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="category-name-am">Name (Amharic)</Label>
              <Input
                id="category-name-am"
                value={nameAm}
                onChange={(event) => setNameAm(event.target.value)}
                placeholder="Amharic name"
                maxLength={80}
              />
            </div>

            <div className="grid items-start gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="category-icon">Icon</Label>
                <IconSelect
                  id="category-icon"
                  value={icon}
                  onChange={setIcon}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Color</Label>
                <ColorPicker value={color} onChange={setColor} />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="category-sort">Sort order</Label>
              <Input
                id="category-sort"
                type="number"
                min={0}
                step={1}
                value={sortOrder}
                onChange={(event) =>
                  setSortOrder(Math.max(0, Number(event.target.value) || 0))
                }
              />
              <p className="text-xs text-muted-foreground">
                Lower numbers appear first.
              </p>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? <Spinner /> : editingId ? <Save /> : <Plus />}
              {saving ? "Saving…" : editingId ? "Save changes" : "Add category"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
