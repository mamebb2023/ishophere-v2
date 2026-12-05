import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const SIZES: Record<string, string> = {
  xs: "h-10 w-10",
  sm: "h-16 w-16",
  md: "h-20 w-20",
  lg: "h-24 w-24",
  card: "aspect-square h-full w-full",
};

interface ItemImageProps {
  src: string | null | undefined;
  alt: string;
  size?: string;
  className?: string;
  icon?: React.ComponentType<{ size?: number }>;
  label?: string;
  soldOut?: boolean;
  fill?: boolean;
}

export function ItemImage({
  src,
  alt,
  size = "md",
  className,
  icon: Icon = ShoppingBag,
  label,
  soldOut,
  fill,
}: ItemImageProps) {
  const { t } = useTranslation();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(src) && !imageFailed;
  const sizeClass = SIZES[size] ?? size;
  const imageSrc = src ?? "";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-muted",
        fill ? "aspect-square" : "",
        sizeClass,
        className,
      )}
    >
      {showImage ? (
        <>
          {fill && (
            <img
              src={imageSrc}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-90 blur-md"
            />
          )}
          <img
            src={imageSrc}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="relative h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100"
          />
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
          <Icon size={12} />
          {label ? <span className="text-xs">{label}</span> : null}
        </div>
      )}
      {soldOut ? (
        <Badge className="absolute inset-s-1.5 top-1.5 border-transparent bg-foreground px-2 text-[10px] text-background shadow-sm sm:inset-s-2 sm:top-2 sm:px-2.5 sm:text-xs">
          {t("item.soldOut")}
        </Badge>
      ) : null}
    </div>
  );
}
