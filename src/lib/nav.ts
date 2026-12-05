import {
  Bell,
  House,
  ShoppingCart,
  Store,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavBadge = "cart" | "notifications";

export type NavLabelKey =
  | "nav.home"
  | "nav.shop"
  | "nav.cart"
  | "nav.notifications"
  | "nav.account";

export interface NavItem {
  to: string;
  labelKey: NavLabelKey;
  icon: LucideIcon;
  /** Highlight only on an exact path match (used for the home route). */
  end?: boolean;
  badge?: NavBadge;
}

export const navItems: NavItem[] = [
  { to: "/", labelKey: "nav.home", icon: House, end: true },
  { to: "/items", labelKey: "nav.shop", icon: Store },
  { to: "/cart", labelKey: "nav.cart", icon: ShoppingCart, badge: "cart" },
  {
    to: "/notifications",
    labelKey: "nav.notifications",
    icon: Bell,
    badge: "notifications",
  },
  { to: "/account", labelKey: "nav.account", icon: UserRound },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  if (item.to === "/items") {
    // Keep the shop entry lit on product detail pages too.
    return pathname === "/items" || pathname.startsWith("/item/");
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}
