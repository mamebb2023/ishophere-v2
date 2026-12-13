import { useEffect } from "react";
import { PLAY_STORE_URL } from "@/lib/app-release";

/**
 * The Android app now ships through Google Play. Keep `/download` working for
 * old links, QR codes, and cached banners by sending visitors to the listing.
 */
export function PlayStoreRedirect() {
  useEffect(() => {
    window.location.replace(PLAY_STORE_URL);
  }, []);

  return null;
}
