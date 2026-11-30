import { Outlet, useLocation } from "react-router-dom";
import { AppDownloadPromo } from "@/components/layout/AppDownloadPromo";
import { DeviceNotificationPrompt } from "@/components/layout/DeviceNotificationPrompt";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { SkipLink } from "@/components/layout/SkipLink";

export function ShopLayout() {
  const { pathname } = useLocation();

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
        className="mx-auto w-full max-w-7xl flex-1 px-safe pb-mobile-nav pt-4"
      >
        <div key={pathname} className="animate-fade-up">
          <Outlet />
        </div>
      </main>
      <Footer />
      <MobileNav />
      <DeviceNotificationPrompt />
    </div>
  );
}
