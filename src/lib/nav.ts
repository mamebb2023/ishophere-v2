import {
  Bell,
  House,
  ShoppingCart,
  Store,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavBadge = "cart" | "notifications";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Highlight only on an exact path match (used for the home route). */
  end?: boolean;
  badge?: NavBadge;
}

export const navItems: NavItem[] = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/items", label: "Shop", icon: Store },
  { to: "/cart", label: "Cart", icon: ShoppingCart, badge: "cart" },
  {
    to: "/notifications",
    label: "Notifications",
    icon: Bell,
    badge: "notifications",
  },
  { to: "/account", label: "Account", icon: UserRound },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  if (item.to === "/items") {
    // Keep the shop entry lit on product detail pages too.
    return pathname === "/items" || pathname.startsWith("/item/");
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}
