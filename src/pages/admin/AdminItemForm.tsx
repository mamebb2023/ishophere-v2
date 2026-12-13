import {
  Fragment,
  createElement,
  useCallback,
  useEffect,
  useState,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  Ban,
  ChevronDown,
  Image,
  PackagePlus,
  PencilLine,
  PackageX,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { CategoryChip } from "@/components/shop/CategoryChip";
import { EmptyState } from "@/components/EmptyState";
import {
  categoryColor,
  categoryForeground,
  categoryIcon,
} from "@/lib/category-icons";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/format";
import { centsToPrice, priceToCents } from "@/lib/money";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { deleteItemImage, uploadItemImage } from "@/lib/storage";
import type { Category, Item } from "@/lib/types";

const itemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
  name_ar: z.string().trim().max(120, "Name is too long").optional().or(z.literal("")),
  name_am: z.string().trim().max(120, "Name is too long").optional().or(z.literal("")),
  description: z
    .string()
    .trim()
    .max(2000, "Description is too long")
    .optional()
    .or(z.literal("")),
  description_ar: z
    .string()
    .trim()
    .max(2000, "Description is too long")
    .optional()
    .or(z.literal("")),
  description_am: z
    .string()
    .trim()
    .max(2000, "Description is too long")
    .optional()
    .or(z.literal("")),
  price: z
    .string()
    .trim()
    .min(1, "Enter a price")
    .refine(
      (value) => /^\d+(\.\d{1,2})?$/.test(value),
      "Use a valid price, e.g. 12.99",
    )
    .refine((value) => Number(value) > 0, "Price must be greater than zero"),
  discount_percent: z
    .number()
    .int("Use a whole percentage")
    .min(0, "Percentage cannot be negative")
    .max(100, "Percentage cannot exceed 100"),
  stock: z.number().int().min(0, "Stock cannot be negative").max(100000),
  category_ids: z.array(z.string()),
  sort_order: z.number().int().min(0).max(100000),
});

type ItemFormValues = z.infer<typeof itemSchema>;

export function AdminItemForm() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: "",
      name_ar: "",
      name_am: "",
      description: "",
      description_ar: "",
      description_am: "",
      price: "",
      discount_percent: 10,
      stock: 0,
      category_ids: [],
      sort_order: 0,
    },
  });

  const selectedCategoryIds = watch("category_ids");
  const selectedCategories = selectedCategoryIds
    .map((categoryId) =>
      categories.find((category) => category.id === categoryId),
    )
    .filter((category): category is Category => Boolean(category));

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const categoriesResult = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (categoriesResult.error) {
      setError(getErrorMessage(categoriesResult.error));
    } else {
      setCategories((categoriesResult.data ?? []) as Category[]);
    }

    if (id) {
      const [itemResult, linksResult] = await Promise.all([
        supabase.from("items").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("item_categories")
          .select("category_id, position")
          .eq("item_id", id)
          .order("position", { ascending: true }),
      ]);

      if (linksResult.error) {
        setError(getErrorMessage(linksResult.error));
      }

      if (itemResult.error) {
        setError(getErrorMessage(itemResult.error));
      } else if (!itemResult.data) {
        setNotFound(true);
      } else {
        const item = itemResult.data as Item;
        const linkedIds = (linksResult.data ?? []).map(
          (link) => link.category_id,
        );
        const categoryIds = linkedIds.length
          ? linkedIds
          : item.category_id
            ? [item.category_id]
            : [];
        setImageUrl(item.image_url);
        reset({
          name: item.name,
          name_ar: item.name_ar ?? "",
          name_am: item.name_am ?? "",
          description: item.description ?? "",
          description_ar: item.description_ar ?? "",
          description_am: item.description_am ?? "",
          price: centsToPrice(item.price_cents),
          discount_percent: item.discount_percent ?? 10,
          stock: item.stock,
          category_ids: categoryIds,
          sort_order: item.sort_order,
        });
      }
    }

    setLoading(false);
  }, [id, reset]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(values: ItemFormValues) {
    setSaving(true);
    setError(null);
    try {
      let finalImageUrl = imageUrl;
      if (imageFile) {
        finalImageUrl = await uploadItemImage(imageFile);
      }

      const categoryIds = values.category_ids;
      const payload = {
        name: values.name.trim(),
        name_ar: values.name_ar?.trim() || null,
        name_am: values.name_am?.trim() || null,
        description: values.description?.trim() || null,
        description_ar: values.description_ar?.trim() || null,
        description_am: values.description_am?.trim() || null,
        price_cents: priceToCents(values.price),
        discount_percent: values.discount_percent,
        stock: values.stock,
        category_id: categoryIds[0] ?? null,
        sort_order: values.sort_order,
        image_url: finalImageUrl,
      };

      let itemId = id ?? null;

      if (isEditing && id) {
        const { error: updateError } = await supabase
          .from("items")
          .update(payload)
          .eq("id", id);
        if (updateError) throw updateError;
        if (imageFile && imageUrl && imageUrl !== finalImageUrl) {
          void deleteItemImage(imageUrl).catch(() => {});
        }
      } else {
        const { data, error: insertError } = await supabase
          .from("items")
          .insert(payload)
          .select("id")
          .single();
        if (insertError) throw insertError;
        itemId = data.id;
      }

      if (!itemId) throw new Error("Missing item id");

      const { error: categoryError } = await supabase.rpc(
        "replace_item_categories",
        {
          p_item_id: itemId,
          p_category_ids: categoryIds,
        },
      );
      if (categoryError) throw categoryError;

      toast.success(isEditing ? "Item updated" : "Item created");
      navigate("/admin/items");
    } catch (submitError) {
      const message = getErrorMessage(submitError);
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        icon={PackageX}
        title="Item not found"
        description="This item may have been deleted."
        action={
          <Button asChild>
            <Link to="/admin/items">Back to items</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <Link
        to="/admin/items"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to items
      </Link>

      <AdminPageHeader
        icon={isEditing ? PencilLine : PackagePlus}
        title={isEditing ? "Edit item" : "New item"}
        description={
          isEditing
            ? "Update product details, stock, or image."
            : "Add a product to the shop."
        }
      />

      {error ? (
        <Alert variant="error" title="Could not save item" className="mb-4">
          <p>{error}</p>
        </Alert>
      ) : null}

      <form
        id="item-form"
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-6 pb-24 lg:grid-cols-[1fr_360px] lg:pb-0"
      >
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <PackagePlus className="h-5 w-5 text-primary" />
            <CardTitle>Item details</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                placeholder="e.g. Fresh sourdough loaf"
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-sm text-destructive">
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name-ar">Name (Arabic)</Label>
              <Input
                id="name-ar"
                placeholder="Arabic name"
                {...register("name_ar")}
              />
              {errors.name_ar ? (
                <p className="text-sm text-destructive">
                  {errors.name_ar.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name-am">Name (Amharic)</Label>
              <Input
                id="name-am"
                placeholder="Amharic name"
                {...register("name_am")}
              />
              {errors.name_am ? (
                <p className="text-sm text-destructive">
                  {errors.name_am.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={6}
                placeholder="What should customers know about this item?"
                {...register("description")}
              />
              {errors.description ? (
                <p className="text-sm text-destructive">
                  {errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="description-ar">Description (Arabic)</Label>
              <Textarea
                id="description-ar"
                rows={4}
                placeholder="Arabic description"
                {...register("description_ar")}
              />
              {errors.description_ar ? (
                <p className="text-sm text-destructive">
                  {errors.description_ar.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="description-am">Description (Amharic)</Label>
              <Textarea
                id="description-am"
                rows={4}
                placeholder="Amharic description"
                {...register("description_am")}
              />
              {errors.description_am ? (
                <p className="text-sm text-destructive">
                  {errors.description_am.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  inputMode="decimal"
                  placeholder="12.99"
                  {...register("price")}
                />
                {errors.price ? (
                  <p className="text-sm text-destructive">
                    {errors.price.message}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="discount_percent">Discount %</Label>
                <Input
                  id="discount_percent"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  {...register("discount_percent", { valueAsNumber: true })}
                />
                {errors.discount_percent ? (
                  <p className="text-sm text-destructive">
                    {errors.discount_percent.message}
                  </p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  Adds a crossed-out original price: 10 shows a 100 item as 110.
                  Customers still pay 100. Set 0 to hide it.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label>Categories</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-auto min-h-11 w-full justify-between gap-2 py-1.5 font-normal max-sm:h-auto max-sm:min-h-10"
                    >
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                        {selectedCategories.length > 0 ? (
                          <>
                            {selectedCategories.slice(0, 2).map((category) => (
                              <CategoryChip
                                key={category.id}
                                category={category}
                              />
                            ))}
                            {selectedCategories.length > 2 ? (
                              <span className="text-xs text-muted-foreground">
                                +{selectedCategories.length - 2}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-muted-foreground">
                            No category
                          </span>
                        )}
                      </span>
                      <ChevronDown className="shrink-0 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className="max-h-72 w-(--radix-dropdown-menu-trigger-width) overflow-y-auto"
                  >
                    <DropdownMenuCheckboxItem
                      checkAlign="end"
                      className="cursor-pointer min-h-10"
                      checked={selectedCategoryIds.length === 0}
                      onCheckedChange={() => setValue("category_ids", [])}
                      onSelect={(event) => event.preventDefault()}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                          <Ban size={14} />
                        </span>
                        <span className="text-muted-foreground">
                          No category
                        </span>
                      </span>
                    </DropdownMenuCheckboxItem>
                    {categories.map((category) => (
                      <Fragment key={category.id}>
                        <DropdownMenuSeparator />
                        <DropdownMenuCheckboxItem
                          checkAlign="end"
                          className="cursor-pointer min-h-10"
                          checked={selectedCategoryIds.includes(category.id)}
                          onCheckedChange={(checked) => {
                            setValue(
                              "category_ids",
                              checked
                                ? [...selectedCategoryIds, category.id]
                                : selectedCategoryIds.filter(
                                    (id) => id !== category.id,
                                  ),
                            );
                          }}
                          onSelect={(event) => event.preventDefault()}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                              style={{
                                backgroundColor: categoryColor(category.color),
                                color: categoryForeground(category.color),
                              }}
                            >
                              {createElement(categoryIcon(category.icon), {
                                size: 14,
                                color: categoryForeground(category.color),
                              })}
                            </span>
                            <span className="truncate">{category.name}</span>
                          </span>
                        </DropdownMenuCheckboxItem>
                      </Fragment>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <p className="text-xs text-muted-foreground">
                  Select multiple categories. The first one is the primary
                  category.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="stock">Stock</Label>
                <Input
                  id="stock"
                  type="number"
                  min={0}
                  step={1}
                  {...register("stock", { valueAsNumber: true })}
                />
                {errors.stock ? (
                  <p className="text-sm text-destructive">
                    {errors.stock.message}
                  </p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  Setting stock to 0 hides the item from the shop.
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sort_order">Sort order</Label>
                <Input
                  id="sort_order"
                  type="number"
                  min={0}
                  step={1}
                  {...register("sort_order", { valueAsNumber: true })}
                />
                <p className="text-xs text-muted-foreground">
                  Lower numbers appear first.
                </p>
                {errors.sort_order ? (
                  <p className="text-sm text-destructive">
                    {errors.sort_order.message}
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Image className="h-5 w-5 text-primary" />
              <CardTitle>Image</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUpload
                currentUrl={imageUrl}
                onFileSelected={setImageFile}
              />
            </CardContent>
          </Card>

          <Card className="hidden lg:block">
            <CardContent className="flex flex-col gap-3 p-5 sm:p-6">
              <Button type="submit" size="lg" disabled={saving}>
                {saving ? <Spinner /> : <Save />}
                {saving
                  ? "Saving…"
                  : isEditing
                    ? "Save changes"
                    : "Create item"}
              </Button>
              <Button asChild variant="outline" type="button">
                <Link to="/admin/items">Cancel</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <Button
            type="submit"
            form="item-form"
            size="lg"
            disabled={saving}
            className="flex-1"
          >
            {saving ? <Spinner /> : <Save />}
            {saving ? "Saving…" : isEditing ? "Save changes" : "Create item"}
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/admin/items">Cancel</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
