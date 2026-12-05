import { useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BellRing, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/hooks/useAuth";
import { useDeviceNotifications } from "@/hooks/useDeviceNotifications";
import {
  dismissNotificationPrompt,
  isPromptDismissed,
} from "@/lib/device-notifications";
import { isNativeApp } from "@/lib/platform";
import { cn } from "@/lib/utils";

const HIDDEN_PATHS = ["/auth", "/account", "/admin/settings"];

export function DeviceNotificationPrompt({
  admin = false,
}: {
  admin?: boolean;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { state, busy, enable } = useDeviceNotifications();
  const [hidden, setHidden] = useState(false);
  const native = isNativeApp();

  const showWeb =
    Boolean(user) &&
    state.support.supported &&
    state.permission === "default" &&
    !hidden &&
    !isPromptDismissed() &&
    !HIDDEN_PATHS.includes(pathname);

  const showNative =
    native &&
    Boolean(user) &&
    state.support.supported &&
    !state.enabled &&
    !hidden &&
    !isPromptDismissed() &&
    !HIDDEN_PATHS.includes(pathname);

  const show = native ? showNative : showWeb;

  if (!show) return null;

  function dismiss() {
    setHidden(true);
    dismissNotificationPrompt();
  }

  async function handleEnable() {
    const result = await enable();
    dismiss();

    if (result.ok) {
      toast.success(t("devicePrompt.enabled"));
    } else if (result.reason === "denied") {
      toast.error(t("devicePrompt.blocked"));
    } else if (result.reason === "ios-install") {
      toast.info(t("devicePrompt.iosInstall"));
    } else if (result.reason === "insecure") {
      toast.error(t("devicePrompt.insecure"));
    } else if (result.reason !== "dismissed") {
      toast.error(t("devicePrompt.unsupported"));
    }
  }

  return (
    <aside
      aria-label={t("devicePrompt.requestLabel")}
      className={cn(
        "fixed inset-x-4 z-30 rounded-2xl border bg-card p-4 shadow-lg sm:inset-s-auto sm:inset-e-6 sm:w-88",
        admin
          ? "bottom-[calc(1rem+env(safe-area-inset-bottom))] md:bottom-6"
          : "bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-6",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <BellRing className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {admin
              ? t("devicePrompt.newOrderAlerts")
              : t("devicePrompt.orderUpdates")}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {admin
              ? t("devicePrompt.newOrderAlertsDescription")
              : t("devicePrompt.orderUpdatesDescription")}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="-me-2 -mt-2"
          onClick={dismiss}
          aria-label={t("devicePrompt.dismiss")}
        >
          <X />
        </Button>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={dismiss}>
          {t("common.notNow")}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => void handleEnable()}
          disabled={busy}
        >
          {busy ? <Spinner /> : <BellRing />}
          {t("common.enable")}
        </Button>
      </div>
    </aside>
  );
}
