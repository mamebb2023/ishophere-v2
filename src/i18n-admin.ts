import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";

import en from "@/locales/en";

/**
 * Admin stays English and LTR even when the signed-in owner uses Arabic or
 * Amharic in the shop. Only the shared chrome is translated; admin page copy
 * is hardcoded English.
 */
export const adminI18n = createInstance();

void adminI18n.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
  returnNull: false,
});
