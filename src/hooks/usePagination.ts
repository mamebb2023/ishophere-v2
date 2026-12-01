import { useEffect, useMemo, useRef, useState } from "react";
import { scrollToTop } from "@/lib/scroll";

interface UsePaginationOptions {
  initialPageSize?: number;
  /** Changing this value returns to page 1 (e.g. the active search or filter). */
  resetKey?: string | number | null;
}

/**
 * Client-side pagination for a list that is already filtered/sorted.
 * Keeps the page in range and slices the list for the current page.
 */
export function usePagination<T>(
  items: T[],
  { initialPageSize = 12, resetKey }: UsePaginationOptions = {},
) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  // Pagination is local state, so the route-level scroll reset never runs for
  // it. Start each new page at the top of the list instead of the footer.
  const previousPageRef = useRef(currentPage);
  useEffect(() => {
    if (previousPageRef.current === currentPage) return;
    previousPageRef.current = currentPage;
    scrollToTop();
  }, [currentPage]);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  // Shrinking the list (e.g. after a delete) must not leave an empty page.
  // The functional update also runs after a simultaneous reset, so the reset wins.
  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  const pageItems = useMemo(
    () => items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [items, currentPage, pageSize],
  );

  function setPageSize(size: number) {
    setPageSizeState(size);
    setPage(1);
  }

  return {
    page: currentPage,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    pageItems,
  };
}
