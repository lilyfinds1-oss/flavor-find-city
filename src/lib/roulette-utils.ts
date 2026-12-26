export interface RouletteRestaurant {
  name: string;
  description?: string | null;
  ambience?: string | null;
  cuisines?: string[] | null;
  tags?: string[] | null;
  signature_dishes?: string[] | null;
  price_range?: string | null;
}

export const ROULETTE_MOODS = [
  { label: "Anything", cuisines: [] as string[], keywords: [] as string[] },
  { label: "Desi BBQ", cuisines: ["desi", "bbq"], keywords: ["bbq", "tikka", "grill", "desi"] },
  { label: "Biryani", cuisines: [] as string[], keywords: ["biryani"] },
  { label: "Fast food", cuisines: ["fast_food", "burger", "pizza"], keywords: ["burger", "pizza", "fast food"] },
  { label: "Cafe & chai", cuisines: ["cafe", "bakery"], keywords: ["cafe", "chai", "coffee", "bakery"] },
  { label: "Late night", cuisines: ["fast_food", "pizza", "burger", "bbq", "cafe"], keywords: ["late night", "24 hours", "24-hour"] },
] as const;

export const ROULETTE_BUDGETS = [
  { label: "Any budget", value: "" },
  { label: "Under Rs. 1,000", value: "$" },
  { label: "Rs. 1,000–2,500", value: "$$" },
  { label: "Rs. 2,500+", value: "$$$+" },
] as const;

export function matchesRouletteBudget(restaurant: RouletteRestaurant, budget: string) {
  if (!budget) return true;
  if (budget === "$$$+") return restaurant.price_range === "$$$" || restaurant.price_range === "$$$$";
  return restaurant.price_range === budget;
}

export function matchesRouletteMood(restaurant: RouletteRestaurant, moodLabel: string) {
  const mood = ROULETTE_MOODS.find((option) => option.label === moodLabel);
  if (!mood || mood.cuisines.length === 0 && mood.keywords.length === 0) return true;
  const cuisines = (restaurant.cuisines || []).map((cuisine) => cuisine.toLowerCase());
  const text = [restaurant.name, restaurant.description, restaurant.ambience, ...(restaurant.tags || []), ...(restaurant.signature_dishes || [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/_/g, " ");
  return mood.cuisines.some((cuisine) => cuisines.includes(cuisine)) || mood.keywords.some((keyword) => text.includes(keyword));
}