import { apiFetch, ApiError } from "./client";
import { designLocally, type DesignRequest, type DesignedRecipe } from "../kitchen/designer";

// ---------------------------------------------------------------------------
// My Kitchen ka API (backend docs/MY_KITCHEN_FRONTEND_HANDOFF.md ke mutabiq).
// Ye functions sirf tab bulaye jate hain jab KITCHEN_API_ENABLED on ho
// (lib/kitchen/flag.ts). Flag off ho to designRecipes() local designer chalata hai.
// ---------------------------------------------------------------------------

/* ---------------- Types (backend ka JSON) ---------------- */

export type KitchenCategory =
  | "produce"
  | "meat_seafood"
  | "dairy"
  | "grains"
  | "pantry"
  | "frozen"
  | "other";

export type KitchenItem = {
  id: string;
  food_id: string | null;
  name: string;
  category: KitchenCategory;
  available: boolean;
  created_at: string;
  updated_at: string;
};

export type Page<T> = { items: T[]; total: number; limit: number; offset: number };

export type Food = { id: string; name: string; category: string; source: string };

export type KitchenNutrient = {
  code: string;
  name: string;
  amount: number;
  unit: string;
  complete: boolean;
  missing_ingredient_count: number;
};

export type KitchenRecipe = {
  recipe_id: string;
  image_url: string | null;
  name: string;
  servings: number;
  total_time_minutes: number;
  meal_tags: string[];
  tags: string[];
  required_equipment: string[];
  total_nutrition: KitchenNutrient[];
  per_serving_nutrition: KitchenNutrient[];
  nutrition_complete: boolean;
  missing_nutrient_codes: string[];
  preference_match_count: number;
  matched_preference_food_names: string[];
  matched_preference_tags: string[];
  matched_ingredient_count: number;
  missing_ingredient_count: number;
  missing_ingredients: { food_id: string; name: string }[];
};

export type KitchenPreviewRequest = {
  meal_type: "breakfast" | "lunch" | "snack" | "dinner";
  max_total_time_minutes: number; // 0–240
  max_missing_ingredients: 0 | 2;
  require_complete_nutrition: boolean;
  limit: number;
  offset: number;
};

export type KitchenPreviewResponse = Page<KitchenRecipe> & {
  matching_basis: string;
  quantity_limitation: string;
  allergy_filtering_supported: boolean;
  unsupported_allergies: string[];
  allergy_filtering_scope: string;
  allergy_limitation: string;
};

export type KitchenTransferResult = {
  grocery_list_id: string;
  source_grocery_item_id: string;
  kitchen_item_id: string;
  status: "transferred" | "already_transferred";
  kitchen_item_created: boolean;
  checked: boolean;
};

export type RecipeDetail = {
  id: string;
  name: string;
  description: string | null;
  servings: number;
  total_time_minutes: number;
  ingredients: {
    food_id: string;
    food_name: string;
    quantity_grams: number;
    display_quantity: string | null;
    display_unit: string | null;
    position: number;
  }[];
  steps: { position: number; instruction: string; phase: string }[];
};

/* ---------------- Food category -> Kitchen group (handoff ki table) ---------------- */

export function kitchenCategoryForFood(category: string | null | undefined): KitchenCategory {
  const c = (category ?? "").trim().toLowerCase().replace(/\s+/g, "_");
  switch (c) {
    case "vegetable":
    case "fruit":
    case "starchy_vegetable":
      return "produce";
    case "grain":
    case "grains":
      return "grains";
    case "protein":
      return "meat_seafood";
    case "dairy":
      return "dairy";
    case "fat":
    case "pantry":
      return "pantry";
    case "frozen":
      return "frozen";
    default:
      return "other";
  }
}

/* ---------------- Reads ---------------- */

const MAX_PAGES = 100; // 100 * 100 = 10,000 (backend ka offset limit)

// Paginated list ke saare pages lao (total ke hisaab se)
async function readAll<T>(path: string, extra = ""): Promise<T[]> {
  const out: T[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const offset = page * 100;
    const r = await apiFetch<Page<T>>(`${path}?limit=100&offset=${offset}${extra}`);
    out.push(...r.items);
    if (r.items.length === 0 || out.length >= r.total) break;
  }
  return out;
}

/** Foods ka poora catalog (ingredient chips isi se bante hain) */
export const fetchFoodCatalog = () => readAll<Food>("/foods");

/** User ki poori kitchen, available aur unavailable dono */
export const fetchKitchenItems = () => readAll<KitchenItem>("/kitchen/items");

/* ---------------- Inventory writes ---------------- */

/** Catalog ki cheez kitchen mein. 201 = nayi, 200 = pehle se thi (available ho ya na ho) */
export function addCatalogItem(foodId: string): Promise<KitchenItem> {
  return apiFetch<KitchenItem>("/kitchen/items", { method: "POST", json: { food_id: foodId } });
}

/** Apni (custom) cheez. Recipes se match nahi hoti kyunke catalog se judi nahi */
export function addCustomItem(name: string, category: KitchenCategory): Promise<KitchenItem> {
  return apiFetch<KitchenItem>("/kitchen/items", {
    method: "POST",
    json: { name, category },
  });
}

/** Tick / untick. Untick par item delete nahi hota, sirf available=false */
export function setItemAvailable(itemId: string, available: boolean): Promise<KitchenItem> {
  return apiFetch<KitchenItem>(`/kitchen/items/${itemId}`, {
    method: "PATCH",
    json: { available },
  });
}

/* ---------------- Shopping list -> kitchen ---------------- */

/** "Bought" ka asli action: item checked + kitchen mein available (ek hi transaction) */
export function transferToKitchen(listId: string, itemId: string): Promise<KitchenTransferResult> {
  return apiFetch<KitchenTransferResult>(
    `/grocery-lists/${listId}/items/${itemId}/kitchen-transfer`,
    { method: "PUT", json: {} },
  );
}

/* ---------------- Recipes ---------------- */

/** Kitchen ki available cheezon se recipes (sirf parhta hai, kuch save nahi karta) */
export function previewKitchenRecipes(req: KitchenPreviewRequest): Promise<KitchenPreviewResponse> {
  return apiFetch<KitchenPreviewResponse>("/kitchen/recipes/preview", {
    method: "POST",
    json: req,
  });
}

const detailCache = new Map<string, Promise<RecipeDetail>>();

/** Recipe ke ingredients (gram) aur steps, popup ke liye */
export function fetchRecipeDetail(recipeId: string): Promise<RecipeDetail> {
  const cached = detailCache.get(recipeId);
  if (cached) return cached;
  const p = apiFetch<RecipeDetail>(`/recipes/${recipeId}`).catch((e: unknown) => {
    detailCache.delete(recipeId);
    throw e;
  });
  detailCache.set(recipeId, p);
  return p;
}

/* ---------------- Error -> user ka message ---------------- */

/** Network toot gaya ya server ka jawab hi nahi aaya: write hua ya nahi, pata nahi */
export function isAmbiguous(e: unknown): boolean {
  if (!(e instanceof ApiError)) return true;
  if (e.status === 0) return true;
  // 503 BUSY lock timeout hai (commit nahi hua). Baqi 5xx (502/504/500) par yaqeen nahi.
  return e.status >= 500 && e.code !== "KITCHEN_BUSY" && e.code !== "GROCERY_LIST_BUSY";
}

export function kitchenErrorMessage(e: unknown): string {
  if (!(e instanceof ApiError)) return "Something went wrong. Please try again.";
  switch (e.code) {
    case "KITCHEN_BUSY":
    case "GROCERY_LIST_BUSY":
      return "Your kitchen is busy saving another change. Try again in a second.";
    case "KITCHEN_UNAVAILABLE":
    case "GROCERY_LIST_UNAVAILABLE":
    case "KITCHEN_RECIPE_PREVIEW_UNAVAILABLE":
      return "My Kitchen is temporarily unavailable. Please try again shortly.";
    case "KITCHEN_ITEM_CONFLICT":
      return "That ingredient is already in your kitchen under another category.";
    case "INVALID_KITCHEN_ITEM":
      return "That ingredient name isn't valid.";
    case "FOOD_NOT_FOUND":
    case "KITCHEN_ITEM_NOT_FOUND":
      return "That ingredient no longer exists. Your kitchen was refreshed.";
    case "GROCERY_LIST_NOT_FOUND":
    case "GROCERY_LIST_ITEM_NOT_FOUND":
      return "This item changed (the list may have been regenerated). Your list was refreshed.";
    case "GROCERY_LIST_ARCHIVED":
      return "This shopping list is archived and can't be changed.";
    case "KITCHEN_TRANSFER_MAPPING_CONFLICT":
    case "INVALID_KITCHEN_TRANSFER":
      return "This item couldn't be added to your kitchen.";
    case "UNSUPPORTED_KITCHEN_DIETARY_RESTRICTIONS":
      return "One of your dietary preferences isn't supported for kitchen recipes yet. Update it in your profile.";
    case "PROFILE_NOT_FOUND":
      return "Finish setting up your profile to get kitchen recipes.";
  }
  if (e.status === 0) return e.message;
  if (e.status >= 500) return "The server didn't respond properly. Please try again.";
  return e.message || "Something went wrong. Please try again.";
}

/* ---------------- Local (flag off) ---------------- */

// Backend band ho (flag off) to recipes local designer se aati hain
export async function designRecipes(req: DesignRequest): Promise<DesignedRecipe[]> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return designLocally(req);
}
