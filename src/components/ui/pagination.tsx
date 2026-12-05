import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  showItemsPerPageSelector?: boolean;
  itemsPerPage?: number;
  onItemsPerPageChange?: (size: number) => void;
  itemsPerPageOptions?: number[];
  className?: string;
}

function getPageWindow(
  currentPage: number,
  totalPages: number,
  showMax: number,
): number[] {
  if (totalPages <= 0) return [1];

  let start = Math.max(1, currentPage - Math.floor(showMax / 2));
  let end = Math.min(totalPages, start + showMax - 1);

  if (end - start + 1 < showMax) {
    start = Math.max(1, end - showMax + 1);
  }

  const pages: number[] = [];
  for (let i = start; i <= end; i++) pages.push(i);
  return pages;
}

/** Responsive pagination with an optional page-size selector. */
export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  isLoading = false,
  showItemsPerPageSelector = false,
  itemsPerPage = 12,
  onItemsPerPageChange,
  itemsPerPageOptions = [6, 9, 12, 24, 48],
  className,
}: PaginationProps) {
  const { t } = useTranslation();
  const displayTotalPages = Math.max(1, totalPages);

  // Mobile: 3 pages · Desktop: 5
  const mobilePages = useMemo(
    () => getPageWindow(currentPage, displayTotalPages, 3),
    [currentPage, displayTotalPages],
  );
  const desktopPages = useMemo(
    () => getPageWindow(currentPage, displayTotalPages, 5),
    [currentPage, displayTotalPages],
  );

  const btnBase =
    "inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40";

  const navBtn = (
    direction: "prev" | "next",
    disabled: boolean,
    onClick: () => void,
  ) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      aria-label={
        direction === "prev"
          ? t("pagination.previous")
          : t("pagination.next")
      }
      className={cn(
        btnBase,
        "size-8 text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {direction === "prev" ? (
        <ChevronLeft className="size-4 rtl:-scale-x-100" />
      ) : (
        <ChevronRight className="size-4 rtl:-scale-x-100" />
      )}
    </button>
  );

  const pageBtn = (page: number, isActive: boolean) => (
    <button
      key={page}
      type="button"
      onClick={() => onPageChange(page)}
      disabled={isLoading}
      aria-current={isActive ? "page" : undefined}
      aria-label={t("pagination.page", { page })}
      className={cn(
        btnBase,
        "h-8 min-w-8 px-2",
        isActive
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {page}
    </button>
  );

  return (
    <nav
      aria-label={t("pagination.label")}
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 px-1 py-2 text-sm",
        className,
      )}
    >
      {/* Left: per-page + indicator */}
      <div className="flex min-w-0 items-center gap-2">
        {showItemsPerPageSelector && onItemsPerPageChange ? (
          <div className="flex items-center gap-1.5 border-e border-border pe-2">
            <span className="hidden whitespace-nowrap text-xs text-muted-foreground sm:inline">
              {t("pagination.perPage")}
            </span>
            <Select
              value={itemsPerPage}
              onChange={(event) =>
                onItemsPerPageChange(Number(event.target.value))
              }
              disabled={isLoading}
              className="h-8 w-auto py-0 text-xs sm:text-xs"
              aria-label={t("pagination.itemsPerPage")}
            >
              {itemsPerPageOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
          </div>
        ) : null}

        <p className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
          {t("pagination.summary", {
            current: currentPage,
            total: displayTotalPages,
          })}
        </p>
      </div>

      {/* Right: prev · pages · next */}
      <div className="flex items-center gap-0.5">
        {navBtn("prev", currentPage <= 1, () =>
          onPageChange(Math.max(1, currentPage - 1)),
        )}

        {/* Mobile: 3 page buttons */}
        <div className="flex items-center gap-0.5 sm:hidden">
          {mobilePages.map((page) => pageBtn(page, page === currentPage))}
        </div>

        {/* Desktop: 5 page buttons */}
        <div className="hidden items-center gap-0.5 sm:flex">
          {desktopPages.map((page) => pageBtn(page, page === currentPage))}
        </div>

        {navBtn("next", currentPage >= displayTotalPages, () =>
          onPageChange(Math.min(displayTotalPages, currentPage + 1)),
        )}
      </div>
    </nav>
  );
}
