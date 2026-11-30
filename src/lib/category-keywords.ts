/**
 * Category names/slugs that trigger special presentation.
 * Keep this list short — each keyword changes how items are rendered.
 */
export const RESERVED_CATEGORY_KEYWORDS = ["featured"] as const;

type CategoryIdentity = {
  name?: string | null;
  slug?: string | null;
};

/** True when the category's slug or name matches a reserved keyword. */
export function isReservedCategory(
  category?: CategoryIdentity | null,
): boolean {
  if (!category) return false;

  return [category.slug, category.name].some((value) => {
    if (!value) return false;
    return (RESERVED_CATEGORY_KEYWORDS as readonly string[]).includes(
      value.trim().toLowerCase(),
    );
  });
}

/** Notice shown in the admin form when a reserved keyword is used. */
export function reservedCategoryNotice(): string {
  const labels = RESERVED_CATEGORY_KEYWORDS.map(
    (keyword) => `"${keyword.charAt(0).toUpperCase()}${keyword.slice(1)}"`,
  ).join(" and ");

  return `${labels} ${RESERVED_CATEGORY_KEYWORDS.length > 1 ? "are" : "is"} a reserved keyword. Items in this category show their badge on the product image instead of the usual category spot.`;
}
