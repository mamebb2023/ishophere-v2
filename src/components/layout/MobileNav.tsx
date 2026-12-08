import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useCart } from "@/hooks/useCart";
import { useNotifications } from "@/hooks/useNotifications";
import { formatCount } from "@/lib/format";
import { isNavItemActive, navItems } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const { t } = useTranslation();
  const { count } = useCart();
  const { unreadCount } = useNotifications();
  const { pathname } = useLocation();

  return (
    <nav
      aria-label={t("nav.primary")}
      className="fixed inset-x-0 bottom-0 z-40 min-h-16 border-t bg-background md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 justify-items-center gap-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] ps-[max(0.5rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))]">
        {navItems.map((item) => {
          const active = isNavItemActive(item, pathname);
          const badge =
            item.badge === "cart"
              ? count
              : item.badge === "notifications"
                ? unreadCount
                : 0;

          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-13 w-full min-w-0 max-w-20 flex-col items-center justify-center gap-1 rounded-xl px-0 text-[10px] font-medium transition-all duration-150 active:scale-95 motion-reduce:active:scale-100",
                active
                  ? "bg-[linear-gradient(to_bottom,var(--brand-2),var(--brand))] text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate tracking-tight">
                {t(item.labelKey)}
              </span>
              {badge > 0 ? (
                <span
                  key={badge}
                  className={cn(
                    "absolute inset-e-[calc(50%-22px)] top-1.5 flex animate-scale-in h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold",
                    item.badge === "notifications"
                      ? "bg-destructive text-destructive-foreground"
                      : active
                        ? "bg-primary-foreground text-primary"
                        : "bg-primary text-primary-foreground",
                  )}
                >
                  {formatCount(badge)}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
