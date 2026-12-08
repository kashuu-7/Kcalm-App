// My Kitchen ke ingredients. Tags batate hain ke kis diet/allergy mein ye cheez nahi chalti.
export type Tag =
  | "meat"
  | "fish"
  | "shellfish"
  | "egg"
  | "dairy"
  | "gluten"
  | "nuts"
  | "soy"
  | "sesame"
  | "honey";

export type CategoryId =
  | "vegetables"
  | "fruits"
  | "protein"
  | "dairy"
  | "grains"
  | "legumes"
  | "spices"
  | "oils";

export type Ingredient = {
  id: string;
  label: string;
  cat: CategoryId;
  tags?: Tag[];
  // true = pehli baar kholne par pehle se tick
  on?: boolean;
  custom?: boolean;
};

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "vegetables", label: "Vegetables" },
  { id: "fruits", label: "Fruits" },
  { id: "protein", label: "Protein" },
  { id: "dairy", label: "Dairy" },
  { id: "grains", label: "Grains & bread" },
  { id: "legumes", label: "Legumes" },
  { id: "spices", label: "Spices & herbs" },
  { id: "oils", label: "Oils & sauces" },
];

export const BASE_INGREDIENTS: Ingredient[] = [
  // Vegetables
  { id: "spinach", label: "Spinach", cat: "vegetables", on: true },
  { id: "broccoli", label: "Broccoli", cat: "vegetables", on: true },
  { id: "tomato", label: "Tomato", cat: "vegetables", on: true },
  { id: "onion", label: "Onion", cat: "vegetables", on: true },
  { id: "bell-pepper", label: "Bell pepper", cat: "vegetables", on: true },
  { id: "cucumber", label: "Cucumber", cat: "vegetables", on: true },
  { id: "carrot", label: "Carrot", cat: "vegetables", on: true },
  { id: "zucchini", label: "Zucchini", cat: "vegetables" },
  { id: "mushrooms", label: "Mushrooms", cat: "vegetables" },
  { id: "cauliflower", label: "Cauliflower", cat: "vegetables", on: true },
  { id: "potato", label: "Potato", cat: "vegetables", on: true },
  { id: "sweet-potato", label: "Sweet potato", cat: "vegetables", on: true },
  { id: "garlic", label: "Garlic", cat: "vegetables", on: true },
  { id: "ginger", label: "Ginger", cat: "vegetables", on: true },
  { id: "green-chili", label: "Green chili", cat: "vegetables", on: true },
  // Fruits
  { id: "banana", label: "Banana", cat: "fruits", on: true },
  { id: "apple", label: "Apple", cat: "fruits", on: true },
  { id: "berries", label: "Berries", cat: "fruits" },
  { id: "mango", label: "Mango", cat: "fruits" },
  { id: "lemon", label: "Lemon", cat: "fruits", on: true },
  { id: "avocado", label: "Avocado", cat: "fruits", on: true },
  // Protein
  { id: "chicken-breast", label: "Chicken breast", cat: "protein", tags: ["meat"], on: true },
  { id: "eggs", label: "Eggs", cat: "protein", tags: ["egg"], on: true },
  { id: "salmon", label: "Salmon", cat: "protein", tags: ["fish"] },
  { id: "minced-beef", label: "Minced beef", cat: "protein", tags: ["meat"] },
  { id: "tofu", label: "Tofu", cat: "protein", tags: ["soy"] },
  { id: "tuna", label: "Tuna (canned)", cat: "protein", tags: ["fish"] },
  { id: "prawns", label: "Prawns", cat: "protein", tags: ["shellfish"] },
  { id: "paneer", label: "Paneer", cat: "protein", tags: ["dairy"] },
  // Dairy
  { id: "greek-yogurt", label: "Greek yogurt", cat: "dairy", tags: ["dairy"], on: true },
  { id: "milk", label: "Milk", cat: "dairy", tags: ["dairy"], on: true },
  { id: "feta", label: "Feta", cat: "dairy", tags: ["dairy"], on: true },
  { id: "cheddar", label: "Cheddar", cat: "dairy", tags: ["dairy"], on: true },
  { id: "butter", label: "Butter", cat: "dairy", tags: ["dairy"], on: true },
  // Grains & bread
  { id: "rice", label: "Rice", cat: "grains", on: true },
  { id: "brown-rice", label: "Brown rice", cat: "grains" },
  { id: "quinoa", label: "Quinoa", cat: "grains", on: true },
  { id: "oats", label: "Oats", cat: "grains", tags: ["gluten"] },
  { id: "pasta", label: "Pasta", cat: "grains", tags: ["gluten"] },
  { id: "bread", label: "Bread", cat: "grains", tags: ["gluten"] },
  { id: "roti", label: "Roti / tortilla", cat: "grains", tags: ["gluten"] },
  // Legumes
  { id: "chickpeas", label: "Chickpeas", cat: "legumes", on: true },
  { id: "lentils", label: "Lentils", cat: "legumes", on: true },
  { id: "kidney-beans", label: "Kidney beans", cat: "legumes" },
  { id: "edamame", label: "Edamame", cat: "legumes", tags: ["soy"] },
  { id: "black-beans", label: "Black beans", cat: "legumes" },
  // Spices & herbs
  { id: "cumin", label: "Cumin", cat: "spices" },
  { id: "turmeric", label: "Turmeric", cat: "spices" },
  { id: "chili-flakes", label: "Chili flakes", cat: "spices", on: true },
  { id: "garam-masala", label: "Garam masala", cat: "spices" },
  { id: "black-pepper", label: "Black pepper", cat: "spices", on: true },
  { id: "paprika", label: "Paprika", cat: "spices", on: true },
  { id: "coriander", label: "Fresh coriander", cat: "spices" },
  { id: "oregano", label: "Dried oregano", cat: "spices" },
  // Oils & sauces
  { id: "olive-oil", label: "Olive oil", cat: "oils", on: true },
  { id: "soy-sauce", label: "Soy sauce", cat: "oils", tags: ["soy", "gluten"] },
  { id: "honey", label: "Honey", cat: "oils", tags: ["honey"] },
  { id: "peanut-butter", label: "Peanut butter", cat: "oils", tags: ["nuts"] },
  { id: "tahini", label: "Tahini", cat: "oils", tags: ["sesame"] },
  { id: "tomato-paste", label: "Tomato paste", cat: "oils", on: true },
  { id: "vinegar", label: "Vinegar", cat: "oils" },
  { id: "walnuts", label: "Walnuts", cat: "oils", tags: ["nuts"], on: true },
];

export const DEFAULT_TICKED: string[] = BASE_INGREDIENTS.filter((i) => i.on).map(
  (i) => i.id,
);

// Profile ki diet/allergy -> kaun se tags band hain
const DIET_BLOCKS: Record<string, Tag[]> = {
  vegetarian: ["meat", "fish", "shellfish"],
  vegan: ["meat", "fish", "shellfish", "dairy", "egg", "honey"],
  pescatarian: ["meat"],
  "dairy-free": ["dairy"],
  "lactose-free": ["dairy"],
  "gluten-free": ["gluten"],
};

const ALLERGEN_BLOCKS: Record<string, Tag[]> = {
  nuts: ["nuts"],
  seafood: ["fish", "shellfish"],
  eggs: ["egg"],
  soy: ["soy"],
  dairy: ["dairy"],
  sesame: ["sesame"],
};

export function blockedTags(diets: string[], allergens: string[]): Set<Tag> {
  const out = new Set<Tag>();
  for (const d of diets) for (const t of DIET_BLOCKS[d] ?? []) out.add(t);
  for (const a of allergens) for (const t of ALLERGEN_BLOCKS[a] ?? []) out.add(t);
  return out;
}

export function isBlocked(item: Ingredient, blocked: Set<Tag>): boolean {
  return (item.tags ?? []).some((t) => blocked.has(t));
}

const DIET_LABELS: Record<string, string> = {
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  pescatarian: "Pescatarian",
  "dairy-free": "Lactose free",
  "lactose-free": "Lactose free",
  "gluten-free": "Gluten free",
  halal: "Halal",
};

const ALLERGEN_LABELS: Record<string, string> = {
  nuts: "nuts",
  seafood: "seafood",
  eggs: "eggs",
  soy: "soy",
  dairy: "dairy",
  sesame: "sesame",
};

// "Following: Lactose free · Gluten free · Halal" ke liye naam
export function followingLabels(diets: string[], allergens: string[]): string[] {
  const out: string[] = [];
  for (const d of diets) {
    const label = DIET_LABELS[d];
    if (label && !out.includes(label)) out.push(label);
  }
  for (const a of allergens) {
    const label = ALLERGEN_LABELS[a];
    if (label) out.push(`No ${label}`);
  }
  return out;
}
