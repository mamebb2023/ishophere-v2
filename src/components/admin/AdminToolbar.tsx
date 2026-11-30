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
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative w-full sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          className="pl-9"
        />
      </div>
      <Button variant="outline" size="sm" onClick={onRefresh}>
        <RefreshCw />
        Refresh
      </Button>
      {filter}
      <span className="ml-auto text-sm text-muted-foreground">
        {count} {label}
        {count === 1 ? "" : "s"}
      </span>
    </div>
  );
}
