import type { ImageSourcePropType } from "react-native";

export type CategoryVisualKey =
  | "electrical"
  | "plumbing"
  | "cleaning"
  | "moving"
  | "hvac"
  | "tech"
  | "painting"
  | "auto";

export const CATEGORY_VISUALS: Record<CategoryVisualKey, ImageSourcePropType> = {
  electrical: require("../assets/images/categories/cat-electrical.jpg"),
  plumbing: require("../assets/images/categories/cat-plumbing.jpg"),
  cleaning: require("../assets/images/categories/cat-cleaning.jpg"),
  moving: require("../assets/images/categories/cat-moving.jpg"),
  hvac: require("../assets/images/categories/cat-hvac.jpg"),
  tech: require("../assets/images/categories/cat-tech.jpg"),
  painting: require("../assets/images/categories/cat-painting.jpg"),
  auto: require("../assets/images/categories/cat-auto.jpg"),
};

export const HERO_VISUALS = {
  customer: require("../assets/images/heroes/hero-customer.jpg"),
  provider: require("../assets/images/heroes/hero-provider.jpg"),
  admin: require("../assets/images/heroes/hero-admin.jpg"),
  location: require("../assets/images/heroes/hero-location.jpg"),
} as const;

const KEYWORD_MATCHERS: Array<{ key: CategoryVisualKey; terms: string[] }> = [
  { key: "electrical", terms: ["electri", "wiring", "light", "power", "circuit", "solar"] },
  { key: "plumbing", terms: ["plumb", "pipe", "water", "leak", "drain", "bath", "tap"] },
  { key: "cleaning", terms: ["clean", "maid", "sanit", "housekeep", "laundry", "wash", "pest"] },
  { key: "moving", terms: ["mov", "pack", "shift", "reloc", "freight", "deliver", "logistics"] },
  { key: "hvac", terms: ["hvac", "ac", "air", "cool", "heat", "appliance", "fridge", "repair"] },
  { key: "tech", terms: ["it", "tech", "comput", "laptop", "network", "software", "smart", "wifi"] },
  { key: "painting", terms: ["paint", "renovat", "wall", "decor", "plaster", "carpen", "interior"] },
  { key: "auto", terms: ["auto", "car", "bike", "vehicle", "mechanic", "tire", "detailing"] },
];

export function resolveCategoryVisual(label?: string | null): ImageSourcePropType {
  const normalized = (label || "").toLowerCase();
  for (const matcher of KEYWORD_MATCHERS) {
    if (matcher.terms.some((term) => normalized.includes(term))) {
      return CATEGORY_VISUALS[matcher.key];
    }
  }
  const keys = Object.keys(CATEGORY_VISUALS) as CategoryVisualKey[];
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return CATEGORY_VISUALS[keys[hash % keys.length]];
}
