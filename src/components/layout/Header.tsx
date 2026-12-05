import { Link, useLocation } from "react-router-dom";
import { Bell, LayoutDashboard, ShoppingCart, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LanguageMenu, LanguageMenuItems } from "./LanguageMenu";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useNotifications } from "@/hooks/useNotifications";
import { useSettings } from "@/hooks/useSettings";
import { isNavItemActive, navItems } from "@/lib/nav";
import { getUserDisplayName, getUserIdentifier } from "@/lib/user";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SearchBar } from "@/components/ui/search-bar";

export function Header({
  withSafeArea = true,
  showLanguage = true,
}: {
  withSafeArea?: boolean;
  showLanguage?: boolean;
}) {
  const { t } = useTranslation();
  const { user, profile, isAdmin } = useAuth();
  const { count } = useCart();
  const { unreadCount } = useNotifications();
  const { settings } = useSettings();
  const { pathname } = useLocation();
  const displayName = getUserDisplayName(user, profile);
  const identifier = getUserIdentifier(user, profile);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-background",
        withSafeArea && "pt-[env(safe-area-inset-top)]",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-safe">
        <Link
          to="/"
          className="group flex min-w-0 items-center gap-2 transition-transform duration-150 active:scale-95 motion-reduce:active:scale-100"
        >
          <img
            src="/logo.png"
            alt=""
            className="h-9 w-9 shrink-0 rounded-sm object-cover shadow-sm transition-transform duration-200 ease-out group-hover:rotate-6 group-hover:scale-110 motion-reduce:group-hover:transform-none"
          />
          <span className="truncate text-base font-bold tracking-tight sm:text-lg">
            {settings.shop_name}
          </span>
        </Link>

        {/* Desktop search bar */}
        <div className="hidden md:flex flex-1 max-w-xl">
          <SearchBar className="w-full" />
        </div>

        <div className="flex items-center gap-1">
          {showLanguage ? (
            <div className="hidden md:flex">
              <LanguageMenu />
            </div>
          ) : null}

          <div className="hidden md:flex items-center gap-1">
            <Button asChild variant="ghost" size="icon" className="relative">
              <Link
                to="/notifications"
                aria-label={
                  unreadCount > 0
                    ? t("header.notificationsUnread", { count: unreadCount })
                    : t("header.notifications")
                }
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 ? (
                  <span
                    key={unreadCount}
                    className="absolute -end-0.5 -top-0.5 flex h-5 min-w-5 animate-scale-in items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground ring-2 ring-background"
                  >
                    {formatCount(unreadCount)}
                  </span>
                ) : null}
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="relative">
              <Link
                to="/cart"
                aria-label={t("header.cartItems", { count })}
              >
                <ShoppingCart className="h-5 w-5" />
                {count > 0 ? (
                  <span
                    key={count}
                    className="absolute -end-0.5 -top-0.5 flex h-5 min-w-5 animate-scale-in items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground"
                  >
                    {formatCount(count)}
                  </span>
                ) : null}
              </Link>
            </Button>
          </div>

          {!user && showLanguage ? (
            <div className="md:hidden">
              <LanguageMenu compact />
            </div>
          ) : null}

          {user ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={t("header.accountMenu")}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg transition-[background-color,scale] duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 aria-expanded:bg-accent motion-reduce:active:scale-100"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <User className="h-5 w-5" />
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="normal-case tracking-normal">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {displayName}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {identifier && identifier !== displayName
                      ? `${identifier} · `
                      : ""}
                    {isAdmin ? t("header.shopOwner") : t("header.customer")}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {navItems.map((item) => {
                  const active = isNavItemActive(item, pathname);
                  const badge =
                    item.badge === "cart"
                      ? count
                      : item.badge === "notifications"
                        ? unreadCount
                        : 0;

                  return (
                    <DropdownMenuItem
                      key={item.to}
                      asChild
                      className={cn(
                        "cursor-pointer rounded-lg font-medium",
                        active &&
                          "bg-primary text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                      )}
                    >
                      <Link
                        to={item.to}
                        aria-current={active ? "page" : undefined}
                      >
                        <item.icon />
                        <span>{t(item.labelKey)}</span>
                        {badge > 0 ? (
                          <span
                            className={cn(
                              "ms-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold",
                              active
                                ? "bg-primary-foreground text-primary"
                                : item.badge === "notifications"
                                  ? "bg-destructive text-destructive-foreground"
                                  : "bg-primary text-primary-foreground",
                            )}
                          >
                            {formatCount(badge)}
                          </span>
                        ) : null}
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
                {showLanguage ? (
                  <div className="md:hidden">
                    <DropdownMenuSeparator />
                    <LanguageMenuItems />
                  </div>
                ) : null}
                {isAdmin ? (
                  <div className="mt-1 border-t border-border pt-1">
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer justify-center rounded-lg bg-primary font-semibold text-primary-foreground focus:bg-primary/90 focus:text-primary-foreground"
                    >
                      <Link to="/admin">
                        <LayoutDashboard />
                        {t("header.adminDashboard")}
                      </Link>
                    </DropdownMenuItem>
                  </div>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" className="h-10">
              <Link to="/auth">{t("header.signIn")}</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
