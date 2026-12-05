import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import am from "@/locales/am";
import ar from "@/locales/ar";
import en from "@/locales/en";
import {
  DEFAULT_LANGUAGE,
  readStoredLanguage,
  type AppLanguage,
} from "@/lib/languages";

const initialLanguage = readStoredLanguage() ?? DEFAULT_LANGUAGE;

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
    am: { translation: am },
  },
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: ["en", "ar", "am"],
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
  returnNull: false,
});

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: {
      translation: typeof en;
    };
  }
}

export function currentLanguage(): AppLanguage {
  const value = i18n.resolvedLanguage ?? i18n.language;
  return value === "ar" || value === "am" ? value : "en";
}

export default i18n;
