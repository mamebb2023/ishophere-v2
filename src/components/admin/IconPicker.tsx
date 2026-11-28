import { cn } from "@/lib/utils";
import { ICONS } from "@/lib/category-icons";

interface IconPickerProps {
  value: string;
  onChange: (name: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  return (
    <div className="grid grid-cols-6 gap-2 max-h-64 overflow-y-auto p-2 border rounded-xl bg-muted/50">
      {ICONS.map(({ name, Component }) => (
        <button
          key={name}
          type="button"
          aria-label={`Icon: ${name}`}
          onClick={() => onChange(name)}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-colors",
            value === name
              ? "ring-2 ring-offset-1 ring-primary bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <Component size={16} />
        </button>
      ))}
    </div>
  );
}
