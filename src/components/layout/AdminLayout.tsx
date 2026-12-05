import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useRef, useLayoutEffect, type MouseEvent } from "react";
import { I18nextProvider } from "react-i18next";
import { DirectionProvider } from "@radix-ui/react-direction";
import {
  FolderTree,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react";
import { AppDownloadPromo } from "@/components/layout/AppDownloadPromo";
import { Header } from "@/components/layout/Header";
import { DeviceNotificationPrompt } from "@/components/layout/DeviceNotificationPrompt";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { SkipLink } from "@/components/layout/SkipLink";
import { adminI18n } from "@/i18n-admin";
import { useDragScroll } from "@/hooks/useDragScroll";
import { useNewOrderCount } from "@/hooks/useNewOrderCount";
import { useSeo } from "@/hooks/useSeo";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/items", label: "Items", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminLayout() {
  const { pathname } = useLocation();
  const newOrderCount = useNewOrderCount();
  const adminScrollRef = useRef<HTMLDivElement>(null);
  const drag = useDragScroll(adminScrollRef);

  // Admin UI stays English and LTR regardless of the customer's language.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = "en";
    root.dir = "ltr";
  }, []);

  // On mobile the tab row scrolls horizontally. Center the tab the user taps
  // so the selected destination is always fully visible.
  function scrollTabIntoView(event: MouseEvent<HTMLAnchorElement>) {
    const nav = adminScrollRef.current;
    if (!nav) return;
    const tab = event.currentTarget;
    const left = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }

  useSeo({
    title: "Admin",
    description: "Tofik Store shop management.",
    noIndex: true,
  });

  return (
    <I18nextProvider i18n={adminI18n}>
      <DirectionProvider dir="ltr">
        <div className="flex min-h-dvh flex-col bg-muted/30">
          <SkipLink />
          {/* Same top bar as the shop layout (ShopLayout.tsx) */}
          <div className="sticky top-0 z-40 bg-background pt-[env(safe-area-inset-top)] has-data-app-promo:bg-[linear-gradient(135deg,var(--brand),var(--brand-2))]">
            <AppDownloadPromo />
            <Header withSafeArea={false} />
          </div>
          <nav
            ref={adminScrollRef}
            onPointerDown={drag.onPointerDown}
            onClickCapture={drag.onClickCapture}
            onDragStart={(event) => event.preventDefault()}
            className="mx-auto relative flex w-full max-w-6xl cursor-grab select-none gap-1 overflow-x-auto px-safe pt-2 z-10 -mb-0.5 active:cursor-grabbing scrollbar-none [&::-webkit-scrollbar]:hidden"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={scrollTabIntoView}
                className={({ isActive }) =>
                  cn(
                    "relative flex shrink-0 items-center gap-2 rounded-t-xl border border-b-0 px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isActive
                      ? "border-b border-b-white bg-card text-foreground"
                      : "border-border bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
                {item.to === "/admin/orders" && newOrderCount > 0 ? (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                    {formatCount(newOrderCount)}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>

          <main
            id="main"
            tabIndex={-1}
            className="mx-2 md:mx-auto md:w-full max-w-6xl px-safe pb-mobile-nav pt-6 border rounded-xl bg-card"
          >
            <div key={pathname} className="animate-fade-up">
              <Outlet />
            </div>
          </main>

          {/* Pushes footer to the bottom on short pages */}
          <div className="flex-1" />

          <DeviceNotificationPrompt admin />

          <Footer />
          <MobileNav />
        </div>
      </DirectionProvider>
    </I18nextProvider>
  );
}
