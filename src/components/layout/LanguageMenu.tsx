import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/hooks/useLanguage";
import { isAppLanguage, LANGUAGES, languageOption } from "@/lib/languages";
import { cn } from "@/lib/utils";

function useLanguageChange() {
  const { language, setLanguage } = useLanguage();

  function handleChange(value: string) {
    if (!isAppLanguage(value) || value === language) return;
    void setLanguage(value);
  }

  return { language, handleChange };
}

/** The radio list reused by the header menu and the mobile profile menu. */
export function LanguageMenuItems() {
  const { t } = useTranslation();
  const { language, handleChange } = useLanguageChange();

  return (
    <>
      <DropdownMenuLabel>{t("language.label")}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={language} onValueChange={handleChange}>
        {LANGUAGES.map((option) => (
          <DropdownMenuRadioItem key={option.code} value={option.code}>
            <span
              lang={option.code}
              dir={option.dir}
              className="truncate text-sm font-medium"
            >
              {option.nativeName}
            </span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
}

interface LanguageMenuProps {
  /** Icon-only trigger used by signed-out mobile visitors. */
  compact?: boolean;
  /** Hide the current language name beside the globe on narrow desktops. */
  showCurrentName?: boolean;
  className?: string;
}

export function LanguageMenu({
  compact = false,
  showCurrentName = true,
  className,
}: LanguageMenuProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const current = languageOption(language);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("language.menuLabel")}
          className={cn(
            "flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-[background-color,scale] duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 aria-expanded:bg-accent motion-reduce:active:scale-100",
            compact && "w-11 px-0",
            className,
          )}
        >
          <Languages className="h-5 w-5 shrink-0" />
          {!compact && showCurrentName ? (
            <span
              lang={current.code}
              dir={current.dir}
              className="hidden max-w-24 truncate lg:inline"
            >
              {current.nativeName}
            </span>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <LanguageMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
