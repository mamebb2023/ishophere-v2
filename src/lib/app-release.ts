import { isNativeApp, PRODUCTION_SITE_URL } from "@/lib/platform";

/**
 * Version of the current web bundle. Bump this alongside `package.json` and
 * `android/app/build.gradle` when shipping a new release.
 */
export const WEB_APP_VERSION = "1.4.0";

/**
 * Where customers install the Android app now that it is published on Google
 * Play. Sideload APK downloads are kept only for older releases.
 */
export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.tofik.store&hl=en";

/**
 * Manifest deployed with the site, describing the newest installable APK.
 * The native app bundles its own assets (and strips `dist/app`), so it must
 * read the live manifest from the production origin.
 */
export const RELEASE_MANIFEST_URL = isNativeApp()
  ? `${PRODUCTION_SITE_URL}/release.json`
  : "/release.json";

export interface AppRelease {
  version: string;
  apkUrl: string;
  size: string;
}

export function apkUrlForVersion(version: string): string {
  return `/app/TofikStore-${version}.apk`;
}

/** Compares dot-separated versions ("1.2.2") numerically. */
export function compareVersions(a: string, b: string): number {
  const parts = (value: string) =>
    value
      .replace(/^v/i, "")
      .split(/[.-]/)
      .map((part) => Number.parseInt(part, 10) || 0);

  const left = parts(a);
  const right = parts(b);
  const length = Math.max(left.length, right.length);

  for (let index = 0; index < length; index += 1) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export function isNewerVersion(candidate: string, current: string): boolean {
  return compareVersions(candidate, current) > 0;
}

/**
 * Reads the release manifest. The cache-buster keeps browsers and the native
 * WebView from showing a stale "latest" version after a new APK is deployed.
 * Any failure is non-fatal: the UI simply shows no update notice.
 */
export async function fetchLatestRelease(
  signal?: AbortSignal,
): Promise<AppRelease | null> {
  try {
    const response = await fetch(`${RELEASE_MANIFEST_URL}?t=${Date.now()}`, {
      cache: "no-store",
      signal,
    });
    if (!response.ok) return null;

    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) return null;

    const record = data as Record<string, unknown>;
    const version =
      typeof record.version === "string" ? record.version.trim() : "";
    if (!/^\d+(\.\d+)*$/.test(version)) return null;

    return {
      version,
      apkUrl:
        typeof record.apkUrl === "string" && record.apkUrl.startsWith("/app/")
          ? record.apkUrl
          : apkUrlForVersion(version),
      size: typeof record.size === "string" ? record.size : "",
    };
  } catch {
    return null;
  }
}
