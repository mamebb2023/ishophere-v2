import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { DirectionProvider } from "@radix-ui/react-direction";
import { toast } from "sonner";
import { LanguageContext } from "@/contexts/language-context";
import { useAuth } from "@/hooks/useAuth";
import i18n from "@/i18n";
import {
  DEFAULT_LANGUAGE,
  isAppLanguage,
  languageDirection,
  readStoredLanguage,
  writeStoredLanguage,
  type AppLanguage,
} from "@/lib/languages";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { user, profile, profileLoading, updateProfile } = useAuth();
  const { pathname } = useLocation();
  const [language, setLanguageState] = useState<AppLanguage>(
    () => readStoredLanguage() ?? DEFAULT_LANGUAGE,
  );
  const lastUserId = useRef<string | null>(null);
  const manualChoice = useRef(false);

  const applyLocalLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    writeStoredLanguage(next);
    if (i18n.resolvedLanguage !== next) {
      void i18n.changeLanguage(next);
    }
  }, []);

  // A new account starts with its own saved choice; don't carry a manual
  // selection from the previous account across a sign-in.
  useEffect(() => {
    const id = user?.id ?? null;
    if (id === lastUserId.current) return;
    lastUserId.current = id;
    manualChoice.current = false;
  }, [user?.id]);

  // Apply the account language, or seed a never-chosen account with the
  // current device choice. The guard prevents the effect from fighting the
  // user's explicit selection while the profile request is in flight.
  useEffect(() => {
    if (!user || !profile || profileLoading || manualChoice.current) return;

    const accountLanguage = isAppLanguage(profile.language)
      ? profile.language
      : null;

    if (accountLanguage) {
      if (accountLanguage !== language) applyLocalLanguage(accountLanguage);
      return;
    }

    void updateProfile({ language }).catch(() => {
      // A failed background seed should not interrupt the first render.
    });
  }, [
    user,
    profile,
    profileLoading,
    language,
    applyLocalLanguage,
    updateProfile,
  ]);

  const setLanguage = useCallback(
    async (next: AppLanguage) => {
      if (!isAppLanguage(next)) return;

      manualChoice.current = true;
      applyLocalLanguage(next);

      if (!user) return;

      try {
        await updateProfile({ language: next });
      } catch {
        toast.error(i18n.t("language.saveFailed"));
      }
    },
    [applyLocalLanguage, user, updateProfile],
  );

  const isAdminRoute = pathname.startsWith("/admin");
  const direction = languageDirection(language);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = isAdminRoute ? "en" : language;
    root.dir = isAdminRoute ? "ltr" : direction;
  }, [direction, isAdminRoute, language]);

  useEffect(() => {
    if (i18n.resolvedLanguage !== language) {
      void i18n.changeLanguage(language);
    }
  }, [language]);

  const value = useMemo(
    () => ({ language, direction, setLanguage }),
    [direction, language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      <DirectionProvider dir={direction}>{children}</DirectionProvider>
    </LanguageContext.Provider>
  );
}
