import { useCallback, useEffect, useState } from "react";
import { App } from "@capacitor/app";

import {
  fetchLatestRelease,
  isNewerVersion,
  WEB_APP_VERSION,
  type AppRelease,
} from "@/lib/app-release";
import { isNativeApp } from "@/lib/platform";

/**
 * Compares the installed app version with the release manifest deployed with
 * the site. Native installs report their own version; the web bundle uses the
 * version it was built with.
 */
export function useAppUpdate() {
  const [currentVersion, setCurrentVersion] = useState(WEB_APP_VERSION);
  const [latestRelease, setLatestRelease] = useState<AppRelease | null>(null);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    const release = await fetchLatestRelease(signal);
    if (!signal?.aborted) setLatestRelease(release);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function init() {
      if (isNativeApp()) {
        try {
          const info = await App.getInfo();
          if (active && info.version) setCurrentVersion(info.version);
        } catch {
          // Older installs may not expose version info; keep the bundled one.
        }
      }
      await refresh(controller.signal);
    }
    void init();

    // Re-check when the user returns to the app after a release went live.
    function onVisible() {
      if (document.visibilityState === "visible") void refresh();
    }
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      active = false;
      controller.abort();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const updateAvailable = Boolean(
    latestRelease && isNewerVersion(latestRelease.version, currentVersion),
  );

  return { currentVersion, latestRelease, updateAvailable };
}
