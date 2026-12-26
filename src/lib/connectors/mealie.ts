import type { SatelliteAdapter } from "./types";

export type MealieAppliance = "Air Fryer" | "Rice Cooker" | "Skillet" | "No-Cook";

export interface MealieRecipe {
  id: string;
  title: string;
  prepMinutes: number;
  servings: number;
  appliance: MealieAppliance;
  macros: {
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  macroTags: string[];
  ingredients: string[];
  steps: string[];
}

export const MOCK_MEALIE_RECIPES: MealieRecipe[] = [
  {
    id: "ml-1",
    title: "Crispy Miso-Glazed Air Fryer Salmon Bowl",
    prepMinutes: 16,
    servings: 2,
    appliance: "Air Fryer",
    macros: { kcal: 540, proteinG: 44, carbsG: 38, fatG: 22 },
    macroTags: ["High Protein", "Under 20m", "Omega-3"],
    ingredients: [
      "350g salmon fillets",
      "2 tbsp white miso paste",
      "1 tbsp mirin + 1 tsp sesame oil",
      "200g steamed edamame",
      "1 cup cooked jasmine rice",
    ],
    steps: [
      "Whisk miso, mirin, and sesame oil; brush evenly over salmon.",
      "Air fry at 200°C for 10 minutes until edges caramelize.",
      "Serve over warm rice with steamed edamame and scallions.",
    ],
  },
  {
    id: "ml-2",
    title: "One-Pot Ginger Chicken & Shiitake Rice Cooker",
    prepMinutes: 12,
    servings: 3,
    appliance: "Rice Cooker",
    macros: { kcal: 510, proteinG: 41, carbsG: 56, fatG: 12 },
    macroTags: ["High Protein", "Meal Prep", "Under 20m"],
    ingredients: [
      "450g boneless chicken thighs, diced",
      "1.5 cups jasmine rice, rinsed",
      "120g sliced shiitake mushrooms",
      "2 tbsp julienned ginger",
      "2 tbsp light soy sauce + 1 tbsp oyster sauce",
    ],
    steps: [
      "Add rinsed rice, broth/water, and aromatics to rice cooker pot.",
      "Lay marinated chicken and shiitake mushrooms directly on top.",
      "Run standard cook cycle; fluff with scallions after 5-minute rest.",
    ],
  },
  {
    id: "ml-3",
    title: "10-Minute Garlic Beef & Broccoli Skillet",
    prepMinutes: 14,
    servings: 2,
    appliance: "Skillet",
    macros: { kcal: 460, proteinG: 46, carbsG: 18, fatG: 21 },
    macroTags: ["High Protein", "Low Carb", "Under 20m"],
    ingredients: [
      "400g lean flank steak, thinly sliced",
      "300g broccoli florets",
      "4 cloves garlic, minced",
      "2 tbsp tamari + 1 tsp rice vinegar",
      "1 tsp toasted sesame seeds",
    ],
    steps: [
      "Sear flank steak on high heat in a carbon-steel skillet for 2 minutes.",
      "Add garlic and broccoli with a splash of water; steam-fry 4 minutes.",
      "Toss with tamari glaze and finish with sesame seeds.",
    ],
  },
  {
    id: "ml-4",
    title: "Greek Yogurt Matcha Protein Overnight Parfait",
    prepMinutes: 5,
    servings: 1,
    appliance: "No-Cook",
    macros: { kcal: 370, proteinG: 36, carbsG: 34, fatG: 9 },
    macroTags: ["High Protein", "Under 20m", "Breakfast"],
    ingredients: [
      "250g 0% Greek yogurt",
      "1 scoop vanilla whey isolate",
      "1 tsp ceremonial matcha powder",
      "40g rolled oats + chia seeds",
      "80g fresh blueberries",
    ],
    steps: [
      "Whisk matcha with a splash of warm water, then fold into yogurt and whey.",
      "Layer with oats, chia seeds, and blueberries in a sealed glass jar.",
    ],
  },
];

export const mealieAdapter: SatelliteAdapter<MealieRecipe[]> = {
  id: "mealie",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/api/recipes`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as MealieRecipe[];
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_MEALIE_RECIPES,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Mealie unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_MEALIE_RECIPES,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
