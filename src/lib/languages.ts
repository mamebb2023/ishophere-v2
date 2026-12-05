export type AppLanguage = "en" | "ar" | "am";

export type TextDirection = "ltr" | "rtl";

export interface LanguageOption {
  code: AppLanguage;
  /** Name shown inside the language menu, in that language. */
  nativeName: string;
  /** English name used for aria labels and debugging. */
  englishName: string;
  dir: TextDirection;
}

export const DEFAULT_LANGUAGE: AppLanguage = "en";

export const LANGUAGE_STORAGE_KEY = "tofik-store:language";

export const LANGUAGES: readonly LanguageOption[] = [
  { code: "en", nativeName: "English", englishName: "English", dir: "ltr" },
  { code: "ar", nativeName: "العربية", englishName: "Arabic", dir: "rtl" },
  { code: "am", nativeName: "አማርኛ", englishName: "Amharic", dir: "ltr" },
] as const;

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === "en" || value === "ar" || value === "am";
}

export function normalizeLanguage(value: unknown): AppLanguage {
  return isAppLanguage(value) ? value : DEFAULT_LANGUAGE;
}

export function languageOption(code: AppLanguage): LanguageOption {
  return LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[0];
}

export function languageDirection(code: AppLanguage): TextDirection {
  return languageOption(code).dir;
}

/**
 * Locale used for dates and numbers. Arabic and Amharic are forced to
 * Latin digits and the Gregorian calendar; English follows the platform.
 */
export function formatLocale(code: AppLanguage): string {
  if (code === "ar") return "ar-u-nu-latn-ca-gregory";
  if (code === "am") return "am-u-nu-latn-ca-gregory";
  return "en";
}

export function readStoredLanguage(): AppLanguage | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isAppLanguage(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredLanguage(language: AppLanguage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Preference still applies for the current session.
  }
}
