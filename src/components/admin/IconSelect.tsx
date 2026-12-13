import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ICONS } from "@/lib/category-icons";

interface IconSelectProps {
  id?: string;
  value: string;
  onChange: (name: string) => void;
}

export function IconSelect({ id, value, onChange }: IconSelectProps) {
  const Selected = ICONS.find((i) => i.name === value)?.Component ?? undefined;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          id={id}
          type="button"
          className={cn(
            "flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 py-2 text-sm transition-[border-color,box-shadow] duration-150 ease-out hover:border-foreground/20 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:border-input disabled:bg-muted disabled:opacity-60 max-sm:h-10",
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {Selected ? (
              <Selected size={16} />
            ) : (
              <span className="text-muted-foreground">Select icon</span>
            )}
            <span className="truncate">{value}</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="max-h-64 overflow-y-auto p-2"
        side="bottom"
        align="start"
      >
        <DropdownMenuGroup>
          <div className="grid grid-cols-6 gap-2">
            {ICONS.map(({ name, Component }) => (
              <DropdownMenuItem
                key={name}
                onClick={() => onChange(name)}
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg p-0 transition-colors",
                  value === name
                    ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-1"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <Component size={16} />
              </DropdownMenuItem>
            ))}
          </div>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
