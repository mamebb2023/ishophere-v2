import { Search, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AdminToolbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onRefresh: () => void;
  count: number;
  label: string;
  placeholder?: string;
  /** Optional filter control, rendered between the actions and the count. */
  filter?: React.ReactNode;
}

export function AdminToolbar({
  query,
  onQueryChange,
  onRefresh,
  count,
  label,
  placeholder = "Search…",
  filter,
}: AdminToolbarProps) {
  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={placeholder}
            className="pl-9"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          aria-label="Refresh"
          className="shrink-0"
        >
          <RefreshCw />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
        {filter}
        <span className="ml-auto hidden text-sm text-muted-foreground sm:inline">
          {count} {label}
          {count === 1 ? "" : "s"}
        </span>
      </div>
      <span className="text-sm text-muted-foreground sm:hidden">
        {count} {label}
        {count === 1 ? "" : "s"}
      </span>
    </div>
  );
}
