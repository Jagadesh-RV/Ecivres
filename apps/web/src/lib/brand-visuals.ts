export type CategoryVisualKey =
  | "electrical"
  | "plumbing"
  | "cleaning"
  | "moving"
  | "hvac"
  | "tech"
  | "painting"
  | "auto";

export const CATEGORY_VISUALS: Record<CategoryVisualKey, string> = {
  electrical: "/images/categories/cat-electrical.jpg",
  plumbing: "/images/categories/cat-plumbing.jpg",
  cleaning: "/images/categories/cat-cleaning.jpg",
  moving: "/images/categories/cat-moving.jpg",
  hvac: "/images/categories/cat-hvac.jpg",
  tech: "/images/categories/cat-tech.jpg",
  painting: "/images/categories/cat-painting.jpg",
  auto: "/images/categories/cat-auto.jpg",
};

export const HERO_VISUALS = {
  customer: "/images/heroes/hero-customer.jpg",
  provider: "/images/heroes/hero-provider.jpg",
  admin: "/images/heroes/hero-admin.jpg",
  location: "/images/heroes/hero-location.jpg",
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

/**
 * Resolves a local Porcelain & Ink card visual for any category or service label.
 */
export function resolveCategoryVisual(label?: string | null): string {
  const normalized = (label || "").toLowerCase();
  for (const matcher of KEYWORD_MATCHERS) {
    if (matcher.terms.some((term) => normalized.includes(term))) {
      return CATEGORY_VISUALS[matcher.key];
    }
  }
  // Deterministic fallback across curated assets when custom categories are added
  const keys = Object.keys(CATEGORY_VISUALS) as CategoryVisualKey[];
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return CATEGORY_VISUALS[keys[hash % keys.length]];
}
