import type { CurrencyCode } from "./currencies";
import type { AppLanguage } from "./languages";

export type OrderStatus = "new" | "confirmed" | "shipped" | "cancelled";

export interface Profile {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  /** Null until the customer chooses a language. */
  language: AppLanguage | null;
}

export interface AdminUser extends Profile {
  created_at: string;
  order_count: number;
  total_spent_cents: number;
  last_order_at: string | null;
  is_admin: boolean;
}

export interface Category {
  id: string;
  name: string;
  name_ar?: string | null;
  name_am?: string | null;
  slug: string;
  sort_order: number;
  created_at: string;
  icon?: string | null;
  color?: string | null;
}

export type ItemCategory = Pick<
  Category,
  "id" | "name" | "name_ar" | "name_am" | "slug" | "icon" | "color" | "sort_order"
>;

export interface Item {
  id: string;
  category_id: string | null;
  name: string;
  name_ar?: string | null;
  name_am?: string | null;
  description: string | null;
  description_ar?: string | null;
  description_am?: string | null;
  price_cents: number;
  /** Storefront-only percentage used to show a crossed-out original price. */
  discount_percent?: number | null;
  stock: number;
  image_url: string | null;
  is_available: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  /** All categories this item belongs to, in the order chosen in the admin form. */
  categories?: ItemCategory[] | null;
  /** Primary (first selected) category, kept for backwards compatibility. */
  category?: ItemCategory | null;
}

export interface CartLine {
  id: string;
  item_id: string;
  quantity: number;
  created_at: string;
  item: Item | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  item_id: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
  item?: Pick<
    Item,
    "id" | "name" | "name_ar" | "name_am" | "image_url"
  > | null;
}

export interface Order {
  id: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  status: OrderStatus;
  /** Amount charged for the flat checkout fee (0 for orders placed before it). */
  fee_cents: number;
  total_cents: number;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}

export type NotificationType = "order_placed" | "order_status";

export interface NotificationData {
  previousStatus?: OrderStatus | null;
  status?: OrderStatus | null;
}

export interface Notification {
  id: string;
  user_id: string;
  order_id: string | null;
  type: NotificationType;
  title: string;
  body: string | null;
  /** Structured fields used to render localized notification copy. */
  data?: NotificationData | null;
  read_at: string | null;
  created_at: string;
}

export interface ShopSettings {
  id: number;
  shop_name: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  currency: CurrencyCode;
  shop_phone: string | null;
  shop_email: string | null;
  shop_address: string | null;
  /** Language used for downloaded admin order receipts. */
  receipt_language: AppLanguage;
  updated_at: string;
}

export const DEFAULT_SETTINGS: ShopSettings = {
  id: 1,
  shop_name: "Tofik Store",
  primary_color: "#1e5b3a",
  secondary_color: "#2f6b4f",
  accent_color: "#e3b341",
  currency: "SAR",
  shop_phone: null,
  shop_email: null,
  shop_address: null,
  receipt_language: "en",
  updated_at: new Date(0).toISOString(),
};
