import { Outlet, useLocation } from "react-router-dom";
import { AppDownloadPromo } from "@/components/layout/AppDownloadPromo";
import { DeviceNotificationPrompt } from "@/components/layout/DeviceNotificationPrompt";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { SkipLink } from "@/components/layout/SkipLink";
import { cn } from "@/lib/utils";

export function ShopLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <div className="sticky top-0 z-40 bg-background pt-[env(safe-area-inset-top)] has-data-app-promo:bg-[linear-gradient(135deg,var(--brand),var(--brand-2))]">
        <AppDownloadPromo />
        <Header withSafeArea={false} />
      </div>
      <main
        id="main"
        tabIndex={-1}
        className={cn(
          "mx-auto flex w-full max-w-7xl flex-1 flex-col px-safe pt-4",
          isHome ? "pb-mobile-nav sm:pb-0" : "pb-mobile-nav",
        )}
      >
        <div key={pathname} className="flex flex-1 flex-col animate-fade-up">
          <Outlet />
        </div>
      </main>
      <Footer flush={isHome} />
      <MobileNav />
      <DeviceNotificationPrompt />
    </div>
  );
}
