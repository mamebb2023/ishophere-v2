import { createContext } from "react";
import type { AppLanguage, TextDirection } from "@/lib/languages";

export interface LanguageContextValue {
  language: AppLanguage;
  direction: TextDirection;
  setLanguage: (language: AppLanguage) => Promise<void>;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);
