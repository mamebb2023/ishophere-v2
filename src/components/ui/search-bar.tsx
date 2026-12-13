import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  /** Pass `value` to control the text yourself (e.g. from the URL). */
  value?: string;
  onChange?: (value: string) => void;
  /** Called on submit. Without it, an uncontrolled bar goes to /items?q=… */
  onSearch?: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onSearch,
  placeholder,
  className,
}: SearchBarProps = {}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [internal, setInternal] = useState("");
  const controlled = value !== undefined;
  const query = controlled ? value : internal;

  function update(next: string) {
    if (!controlled) setInternal(next);
    onChange?.(next);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (onSearch) {
      onSearch(q);
      return;
    }
    if (controlled || !q) return;
    navigate(`/items?q=${encodeURIComponent(q)}`);
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        "flex w-full max-w-xl items-center gap-1 rounded-xl border border-input bg-card p-1 transition-[border-color,box-shadow] duration-150 ease-out hover:border-foreground/20 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
        className,
      )}
    >
      <Input
        type="search"
        value={query}
        onChange={(event) => update(event.target.value)}
        placeholder={placeholder ?? t("searchBar.placeholder")}
        aria-label={t("searchBar.search")}
        className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2 shadow-none hover:border-0 focus-visible:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 max-sm:h-9 [&::-webkit-search-cancel-button]:appearance-none"
      />
      <div className="flex shrink-0 items-center gap-1">
        {query ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 max-sm:h-9 max-sm:w-9"
            aria-label={t("searchBar.clear")}
            onClick={() => update("")}
          >
            <X />
          </Button>
        ) : null}
        <Button
          type="submit"
          size="icon"
          className="h-9 w-9 max-sm:h-9 max-sm:w-9"
          aria-label={t("searchBar.search")}
        >
          <Search />
        </Button>
      </div>
    </form>
  );
}
