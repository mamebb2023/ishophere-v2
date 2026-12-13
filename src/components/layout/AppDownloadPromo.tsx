import { useCallback, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Download, X } from "lucide-react";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import { useSettings } from "@/hooks/useSettings";
import { PLAY_STORE_URL } from "@/lib/app-release";
import { isNativeApp } from "@/lib/platform";
import { Button } from "../ui/button";

const DISMISSED_KEY = "app-download-promo-dismissed";
const DISMISSED_UPDATE_KEY = "app-update-promo-dismissed-version";
const HIDDEN_PATHS = ["/download"];
const DISMISS_DAYS = 7;

function readDismissed(): boolean {
  try {
    const stored = window.localStorage.getItem(DISMISSED_KEY);
    if (!stored) return false;
    const at = Number(stored);
    if (!Number.isFinite(at)) return false;
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function readDismissedUpdateVersion(): string | null {
  try {
    return window.localStorage.getItem(DISMISSED_UPDATE_KEY);
  } catch {
    return null;
  }
}

export function AppDownloadPromo() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { settings } = useSettings();
  const { latestRelease, updateAvailable } = useAppUpdate();
  const [dismissed, setDismissed] = useState(readDismissed);
  const [dismissedVersion, setDismissedVersion] = useState(
    readDismissedUpdateVersion,
  );
  const native = isNativeApp();

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {}
  }, []);

  const dismissUpdate = useCallback(() => {
    const version = latestRelease?.version ?? "";
    setDismissedVersion(version);
    try {
      window.localStorage.setItem(DISMISSED_UPDATE_KEY, version);
    } catch {}
  }, [latestRelease?.version]);

  if (HIDDEN_PATHS.includes(pathname)) return null;

  const updateDismissed = Boolean(
    latestRelease && dismissedVersion === latestRelease.version,
  );
  const showUpdate = updateAvailable && !updateDismissed;
  const showPromo = !native && !dismissed;

  if (showUpdate) {
    return (
      <div
        role="banner"
        aria-label={t("promo.updateAvailable")}
        data-app-promo
        data-app-update
        className="relative bg-[linear-gradient(135deg,var(--brand),var(--brand-2))] text-white"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-safe py-1.5 sm:gap-3 sm:py-2">
          <Download className="size-3.5 shrink-0 sm:size-4" aria-hidden />

          <span className="min-w-0 truncate text-xs font-medium text-white sm:text-sm">
            {t("promo.updateAvailable")}
            {latestRelease ? (
              <span className="font-normal opacity-90">
                {" "}
                — v{latestRelease.version}
              </span>
            ) : null}
          </span>

          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs font-semibold text-brand-accent underline underline-offset-2 hover:opacity-90 sm:text-sm"
          >
            {t("promo.updateNow")}
          </a>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={dismissUpdate}
            aria-label={t("promo.dismissUpdate")}
            className="absolute inset-e-2 top-1/2 size-6 -translate-y-1/2 text-white"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  if (!showPromo) return null;

  return (
    <div
      role="banner"
      aria-label={t("promo.downloadApp")}
      data-app-promo
      className="relative bg-[linear-gradient(135deg,var(--brand),var(--brand-2))] text-white"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-safe py-1.5 sm:gap-3 sm:py-2">
        <Download className="size-3.5 shrink-0 sm:size-4" aria-hidden />

        <span className="min-w-0 truncate text-xs font-medium text-white sm:text-sm">
          {t("promo.getApp")}{" "}
          <span className="hidden font-medium text-white sm:inline md:hidden">
            {t("promo.getAppFaster")}
          </span>
          <span className="hidden font-medium text-white md:inline">
            {t("promo.getAppFasterLive")}
          </span>
        </span>

        {/* Middle dot separates the text from the logo + store name (desktop/tablet) */}
        <span className="mx-1 inline-block text-white">·</span>

        <img
          src="/logo.png"
          alt=""
          className="size-6 shrink-0 rounded-md object-cover shadow-sm sm:size-7"
          aria-hidden
        />

        <span className="min-w-0 truncate text-xs font-medium text-white sm:text-sm">
          {settings.shop_name}
        </span>

        <a
          href={PLAY_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0"
        >
          <img
            src="/google-play-badge.png"
            alt={t("promo.downloadApk")}
            className="h-6 w-auto sm:h-7"
          />
        </a>

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={dismiss}
          aria-label={t("promo.dismissPromo")}
          className="absolute inset-e-2 top-1/2 size-6 -translate-y-1/2 text-white"
        >
          <X className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
