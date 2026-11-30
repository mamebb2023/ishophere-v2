import {
  Apple,
  Astroid,
  Award,
  Bed,
  Book,
  Building2,
  Cake,
  Camera,
  Carrot,
  Coffee,
  Crown,
  Flower,
  Folder,
  FolderTree,
  Gift,
  Guitar,
  Headphones,
  Heart,
  Home,
  House,
  Leaf,
  Laptop,
  MapPin,
  Music,
  Newspaper,
  Package,
  Phone,
  Plane,
  Play,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Soup,
  Sparkles,
  Star,
  Store,
  Tag,
  Train,
  Truck,
  Tv,
  Utensils,
  Watch,
  Wine,
} from "lucide-react";
import { readableForeground } from "./color";

const DEFAULT_ICON = "FolderTree";
const DEFAULT_COLOR = "#1e5b3a";

export const ICONS: {
  name: string;
  Component: React.ComponentType<{ size?: number; color?: string }>;
}[] = [
  { name: "FolderTree", Component: FolderTree },
  { name: "Folder", Component: Folder },
  { name: "Package", Component: Package },
  { name: "ShoppingBag", Component: ShoppingBag },
  { name: "ShoppingCart", Component: ShoppingCart },
  { name: "Tag", Component: Tag },
  { name: "Home", Component: Home },
  { name: "Store", Component: Store },
  { name: "Building", Component: Building2 },
  { name: "Truck", Component: Truck },
  { name: "Leaf", Component: Leaf },
  { name: "Flower", Component: Flower },
  { name: "Apple", Component: Apple },
  { name: "Coffee", Component: Coffee },
  { name: "Wine", Component: Wine },
  { name: "Cake", Component: Cake },
  { name: "Carrot", Component: Carrot },
  { name: "Shirt", Component: Shirt },
  { name: "Watch", Component: Watch },
  { name: "Phone", Component: Phone },
  { name: "Laptop", Component: Laptop },
  { name: "Camera", Component: Camera },
  { name: "Tv", Component: Tv },
  { name: "Headphones", Component: Headphones },
  { name: "Music", Component: Music },
  { name: "Guitar", Component: Guitar },
  { name: "Book", Component: Book },
  { name: "Newspaper", Component: Newspaper },
  { name: "Heart", Component: Heart },
  { name: "Star", Component: Star },
  { name: "Crown", Component: Crown },
  { name: "Gift", Component: Gift },
  { name: "MapPin", Component: MapPin },
  { name: "Plane", Component: Plane },
  { name: "Train", Component: Train },
  { name: "Bed", Component: Bed },
  { name: "Scissors", Component: Scissors },
  { name: "Award", Component: Award },
  { name: "Play", Component: Play },
  { name: "Astroid", Component: Astroid },
  { name: "Sparkles", Component: Sparkles },
  { name: "House", Component: House },
  { name: "Utensils", Component: Utensils },
  { name: "Soup", Component: Soup },
];

const defaultComponent = ICONS.find(
  (icon) => icon.name === DEFAULT_ICON,
)!.Component;

/** Resolve a category icon component, falling back to the default folder tree. */
export function categoryIcon(name: string | null | undefined) {
  return (
    ICONS.find((icon) => icon.name === name)?.Component ?? defaultComponent
  );
}

/** Resolve a category color, falling back to the default brand color. */
export function categoryColor(color: string | null | undefined) {
  return color || DEFAULT_COLOR;
}

/** Pick ink or paper text for a category background, whichever contrasts most. */
export function categoryForeground(color: string | null | undefined) {
  return readableForeground(categoryColor(color));
}
