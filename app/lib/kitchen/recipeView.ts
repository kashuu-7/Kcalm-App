import type { DesignedIngredient, DesignedRecipe, DesignedStep } from "./designer";
import type { KitchenRecipe, KitchenNutrient } from "../api/kitchen";
import { paletteFor } from "../api/meals";

// Recipe card aur popup isi shape ko dikhate hain.
// Local designer (flag off) aur backend preview (flag on) dono yahin convert hote hain.
export type KitchenRecipeView = {
  key: string;
  recipeId: string | null; // backend recipe ho to uska id (Cook now / detail ke liye)
  name: string;
  blurb: string;
  minutes: number;
  imageUrl: string | null;
  art: [string, string, string];
  // Ek serving ke numbers. Backend mein na ho to null (zero nahi banate)
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  nutritionComplete: boolean;
  used: number;
  total: number;
  percent: number;
  missing: { id: string; label: string }[];
  // Local recipe ki details saath aati hain; backend ki popup kholne par aati hain
  ingredients: DesignedIngredient[] | null;
  steps: DesignedStep[] | null;
  badge: string;
};

export function fromDesigned(r: DesignedRecipe): KitchenRecipeView {
  return {
    key: r.id,
    recipeId: null,
    name: r.name,
    blurb: r.blurb,
    minutes: r.minutes,
    imageUrl: null,
    art: r.art,
    kcal: r.kcal,
    proteinG: r.proteinG,
    carbsG: r.carbsG,
    fatG: r.fatG,
    nutritionComplete: true,
    used: r.used,
    total: r.total,
    percent: r.percent,
    missing: r.ingredients.filter((i) => !i.have).map((i) => ({ id: i.id, label: i.label })),
    ingredients: r.ingredients,
    steps: r.steps,
    badge: "Kcalm designer",
  };
}

const amount = (list: KitchenNutrient[], code: string): number | null => {
  const n = list.find((x) => x.code === code);
  return n && Number.isFinite(n.amount) ? Math.round(n.amount) : null;
};

export function fromBackend(r: KitchenRecipe): KitchenRecipeView {
  const total = r.matched_ingredient_count + r.missing_ingredient_count;
  const servings = r.servings > 0 ? r.servings : 1;
  const serves = Number.isInteger(servings) ? servings : servings.toFixed(1);
  return {
    key: r.recipe_id,
    recipeId: r.recipe_id,
    name: r.name,
    blurb: `Makes ${serves} serving${servings === 1 ? "" : "s"}${
      r.required_equipment.length ? ` · Needs ${r.required_equipment.join(", ")}` : ""
    }`,
    minutes: r.total_time_minutes,
    imageUrl: r.image_url,
    art: paletteFor(r.name),
    kcal: amount(r.per_serving_nutrition, "calories"),
    proteinG: amount(r.per_serving_nutrition, "protein"),
    carbsG: amount(r.per_serving_nutrition, "carbohydrates"),
    fatG: amount(r.per_serving_nutrition, "fat"),
    nutritionComplete: r.nutrition_complete,
    used: r.matched_ingredient_count,
    total,
    percent: total > 0 ? Math.round((r.matched_ingredient_count / total) * 100) : 0,
    missing: r.missing_ingredients.map((m) => ({ id: m.food_id, label: m.name })),
    ingredients: null,
    steps: null,
    badge: "From your kitchen",
  };
}
