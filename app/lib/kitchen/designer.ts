import { BASE_INGREDIENTS, type Tag } from "./catalog";

// Abhi recipes yahin phone/browser par design hoti hain.
// Jab backend ka kitchen API tayyar ho, lib/api/kitchen.ts ka designRecipes() usay bulaye ga
// aur ye file sirf backup/demo ke liye reh sakti hai.

export type Meal = "breakfast" | "lunch" | "snack" | "dinner";
export type DesignMode = "only" | "extras";

export const MEALS: { id: Meal; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "snack", label: "Snack" },
  { id: "dinner", label: "Dinner" },
];

export const TIME_OPTIONS: { id: string; label: string; max: number | null }[] = [
  { id: "10", label: "10m", max: 10 },
  { id: "20", label: "20m", max: 20 },
  { id: "30", label: "30m", max: 30 },
  { id: "45", label: "45m+", max: null },
];

// Din ki calories ka kitna hissa har meal ko milta hai
export const MEAL_SHARE: Record<Meal, number> = {
  breakfast: 0.25,
  lunch: 0.32,
  snack: 0.1,
  dinner: 0.33,
};

export type DesignRequest = {
  meal: Meal;
  maxMinutes: number | null; // null = koi had nahi
  mode: DesignMode;
  have: string[]; // tick kiye hue (aur allowed) ingredient ids
  blocked: Tag[]; // diet/allergy ki wajah se band tags
  targetKcal: number;
  seed: number; // Shuffle har baar badalta hai
};

export type DesignedIngredient = { id: string; label: string; have: boolean; grams: number };
export type DesignedStep = { lead: string; text: string }; // lead = bold heading, text = detail

export type DesignedRecipe = {
  id: string;
  name: string;
  blurb: string;
  minutes: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ingredients: DesignedIngredient[];
  used: number;
  total: number;
  percent: number;
  steps: DesignedStep[];
  art: [string, string, string]; // gradient shuru, gradient aakhir, gol ka rang
};

type Template = {
  id: string;
  name: string;
  blurb: string;
  meals: Meal[];
  minutes: number;
  base: { kcal: number; p: number; c: number; f: number };
  ingredients: string[];
  steps: [string, string][]; // [bold heading, detail]
  art: [string, string, string];
};

const TEMPLATES: Template[] = [
  // ---------- Breakfast ----------
  {
    id: "avocado-egg-bowl",
    name: "Avocado & Egg Power Bowl",
    blurb: "Soft eggs over creamy avocado, tomato and spinach.",
    meals: ["breakfast"],
    minutes: 10,
    base: { kcal: 520, p: 28, c: 22, f: 36 },
    ingredients: ["eggs", "avocado", "tomato", "spinach", "lemon", "olive-oil"],
    steps: [
      ["Cook the eggs.", "Boil or soft-cook the eggs for 7 minutes, then peel."],
      ["Wilt the spinach.", "Sauté the spinach in a little olive oil for 1 minute."],
      ["Build the bowl.", "Slice the avocado and tomato into a bowl with the spinach."],
      ["Finish.", "Top with the eggs, a squeeze of lemon and a pinch of salt."],
    ],
    art: ["#FDEFE4", "#F4E3C8", "#9CCB6B"],
  },
  {
    id: "spinach-omelette",
    name: "Spinach & Tomato Omelette",
    blurb: "Fluffy omelette with sautéed onion, tomato and spinach.",
    meals: ["breakfast"],
    minutes: 10,
    base: { kcal: 430, p: 30, c: 12, f: 29 },
    ingredients: ["eggs", "spinach", "tomato", "onion", "olive-oil"],
    steps: [
      ["Soften the onion.", "Cook the chopped onion in olive oil for 2 minutes."],
      ["Add the vegetables.", "Add the tomato and spinach and cook until the spinach wilts."],
      ["Pour in the eggs.", "Add the whisked eggs and cook on low heat until set."],
      ["Fold & serve.", "Fold the omelette and serve hot."],
    ],
    art: ["#FFF3D6", "#F9E1B8", "#E8774E"],
  },
  {
    id: "quinoa-banana-bowl",
    name: "Quinoa Banana Breakfast Bowl",
    blurb: "Warm quinoa with banana, walnuts and a drizzle of honey.",
    meals: ["breakfast"],
    minutes: 15,
    base: { kcal: 480, p: 12, c: 70, f: 17 },
    ingredients: ["quinoa", "banana", "walnuts", "honey"],
    steps: [
      ["Cook the quinoa.", "Rinse the quinoa and simmer in water for 12 minutes."],
      ["Top it.", "Spoon into a bowl and top with sliced banana."],
      ["Finish.", "Scatter crushed walnuts and drizzle with honey."],
    ],
    art: ["#FFF2D1", "#F3E0B5", "#F2C14E"],
  },
  {
    id: "berry-parfait",
    name: "Berry Yogurt Parfait",
    blurb: "Thick Greek yogurt layered with berries and walnuts.",
    meals: ["breakfast", "snack"],
    minutes: 5,
    base: { kcal: 420, p: 24, c: 40, f: 18 },
    ingredients: ["greek-yogurt", "berries", "walnuts", "honey"],
    steps: [
      ["Layer the yogurt.", "Spoon half the yogurt into a glass."],
      ["Add the toppings.", "Add berries and walnuts, then the rest of the yogurt."],
      ["Finish.", "Top with berries and a drizzle of honey."],
    ],
    art: ["#F6E6F5", "#F9D9E3", "#D9577B"],
  },
  {
    id: "sweet-potato-hash",
    name: "Sweet Potato Breakfast Hash",
    blurb: "Crisp sweet potato, peppers and onion topped with eggs.",
    meals: ["breakfast"],
    minutes: 25,
    base: { kcal: 540, p: 24, c: 52, f: 27 },
    ingredients: ["sweet-potato", "eggs", "onion", "bell-pepper", "olive-oil", "paprika"],
    steps: [
      ["Crisp the sweet potato.", "Dice the sweet potato small and pan-fry in olive oil for 12 minutes."],
      ["Add the vegetables.", "Add onion, pepper and paprika and cook 5 more minutes."],
      ["Add the eggs.", "Make wells in the hash, crack in the eggs and cover until set."],
    ],
    art: ["#FDE8D4", "#F6D2AE", "#E8944E"],
  },
  // ---------- Lunch ----------
  {
    id: "chicken-stirfry",
    name: "Chicken breast & Bell pepper Stir-fry",
    blurb: "Quick wok-style bell pepper and broccoli over rice.",
    meals: ["lunch", "dinner"],
    minutes: 20,
    base: { kcal: 720, p: 60, c: 80, f: 17 },
    ingredients: ["chicken-breast", "bell-pepper", "broccoli", "garlic", "ginger", "rice", "olive-oil"],
    steps: [
      ["Slice everything.", "Slice the chicken breast and bell pepper and broccoli, mince the garlic and ginger."],
      ["Cook the rice.", "Start the rice so it is ready with the stir-fry."],
      ["Sear the chicken breast.", "Get the pan very hot and sear until browned."],
      ["Toss in the vegetables.", "Add the vegetables and aromatics and stir-fry for 3–4 minutes."],
      ["Sauce & serve.", "Season, toss and serve hot."],
    ],
    art: ["#FFF0DF", "#FADFC4", "#F2B33D"],
  },
  {
    id: "chicken-karahi",
    name: "Chicken breast Karahi",
    blurb: "Tomato-onion-garlic masala with rice.",
    meals: ["lunch", "dinner"],
    minutes: 30,
    base: { kcal: 705, p: 59, c: 76, f: 18 },
    ingredients: ["chicken-breast", "tomato", "onion", "garlic", "ginger", "green-chili", "rice"],
    steps: [
      ["Cook the rice.", "Cook the rice and keep it warm."],
      ["Build the base.", "Fry the onion, garlic and ginger until golden."],
      ["Make the masala.", "Add chopped tomato and green chili and cook into a thick masala."],
      ["Simmer the chicken.", "Add the chicken and simmer 12 minutes. Serve over the rice."],
    ],
    art: ["#FDEBE6", "#F9D3CB", "#E9604C"],
  },
  {
    id: "hummus-carrots",
    name: "Quick Hummus & Carrot Sticks",
    blurb: "Blended chickpeas with olive oil, served with carrot and cucumber.",
    meals: ["lunch", "snack"],
    minutes: 10,
    base: { kcal: 730, p: 28, c: 99, f: 25 },
    ingredients: ["chickpeas", "olive-oil", "lemon", "garlic", "carrot", "cucumber"],
    steps: [
      ["Blend the hummus.", "Blend chickpeas, garlic, lemon juice and olive oil until smooth."],
      ["Cut the sticks.", "Cut the carrot and cucumber into sticks."],
      ["Serve.", "Serve the hummus with the vegetable sticks."],
    ],
    art: ["#FDEEDC", "#F8DDBE", "#F08A3C"],
  },
  {
    id: "lentil-soup",
    name: "Lentil & Vegetable Soup",
    blurb: "Hearty cumin-scented lentils with carrot and tomato.",
    meals: ["lunch", "dinner"],
    minutes: 30,
    base: { kcal: 620, p: 38, c: 96, f: 8 },
    ingredients: ["lentils", "carrot", "onion", "tomato", "garlic", "cumin"],
    steps: [
      ["Build the base.", "Sauté onion, garlic and cumin for 2 minutes."],
      ["Add the rest.", "Add chopped carrot, tomato and rinsed lentils with 4 cups of water."],
      ["Simmer.", "Simmer for 20 minutes until the lentils are soft, then season."],
    ],
    art: ["#FFF1D6", "#F6DFAF", "#D9822B"],
  },
  {
    id: "quinoa-chickpea-salad",
    name: "Quinoa Chickpea Salad",
    blurb: "Fresh cucumber, tomato and lemon over fluffy quinoa.",
    meals: ["lunch"],
    minutes: 15,
    base: { kcal: 690, p: 26, c: 88, f: 26 },
    ingredients: ["quinoa", "chickpeas", "cucumber", "tomato", "lemon", "olive-oil"],
    steps: [
      ["Cook the quinoa.", "Simmer the quinoa for 12 minutes and let it cool slightly."],
      ["Chop the vegetables.", "Dice the cucumber and tomato."],
      ["Toss it all.", "Toss everything with chickpeas, lemon juice and olive oil."],
    ],
    art: ["#EEF6E0", "#DDEBC4", "#7DB84A"],
  },
  // ---------- Snack ----------
  {
    id: "apple-pb",
    name: "Apple & Peanut Butter",
    blurb: "Crisp apple slices with creamy peanut butter.",
    meals: ["snack"],
    minutes: 3,
    base: { kcal: 240, p: 7, c: 26, f: 12 },
    ingredients: ["apple", "peanut-butter"],
    steps: [
      ["Slice the apple.", "Cut the apple into wedges."],
      ["Serve.", "Serve with a spoonful of peanut butter for dipping."],
    ],
    art: ["#FDE9E4", "#F8D4CA", "#D94F4F"],
  },
  {
    id: "yogurt-walnuts",
    name: "Greek Yogurt & Walnuts",
    blurb: "Protein-rich yogurt with crunchy walnuts and honey.",
    meals: ["snack"],
    minutes: 3,
    base: { kcal: 260, p: 17, c: 18, f: 14 },
    ingredients: ["greek-yogurt", "walnuts", "honey"],
    steps: [
      ["Spoon the yogurt.", "Spoon the yogurt into a bowl."],
      ["Top it.", "Top with crushed walnuts and honey."],
    ],
    art: ["#F3EEFA", "#E4DBF3", "#9A86D6"],
  },
  {
    id: "hummus-cups",
    name: "Chickpea Cucumber Cups",
    blurb: "Lemony mashed chickpeas in cucumber rounds.",
    meals: ["snack"],
    minutes: 8,
    base: { kcal: 220, p: 9, c: 24, f: 10 },
    ingredients: ["chickpeas", "cucumber", "lemon", "olive-oil"],
    steps: [
      ["Mash the chickpeas.", "Mash the chickpeas with lemon juice and olive oil."],
      ["Prep the cups.", "Cut the cucumber into thick rounds and scoop out the centers."],
      ["Fill.", "Fill each cup with the chickpea mix."],
    ],
    art: ["#E9F6EC", "#D4EBD9", "#4E9E5C"],
  },
  {
    id: "egg-carrot",
    name: "Boiled Eggs & Carrot Sticks",
    blurb: "Simple, filling and ready in minutes.",
    meals: ["snack"],
    minutes: 12,
    base: { kcal: 200, p: 14, c: 10, f: 11 },
    ingredients: ["eggs", "carrot", "black-pepper"],
    steps: [
      ["Boil the eggs.", "Boil the eggs for 9 minutes and peel."],
      ["Serve.", "Serve with carrot sticks and black pepper."],
    ],
    art: ["#FFF3D9", "#FBE4B5", "#F29D38"],
  },
  {
    id: "banana-walnut",
    name: "Banana Walnut Bites",
    blurb: "Banana rounds topped with crushed walnuts.",
    meals: ["snack"],
    minutes: 3,
    base: { kcal: 240, p: 5, c: 32, f: 11 },
    ingredients: ["banana", "walnuts"],
    steps: [
      ["Slice the banana.", "Slice the banana into rounds."],
      ["Add the walnuts.", "Press crushed walnuts on each round."],
    ],
    art: ["#FFF6D2", "#FBEAA6", "#F2C230"],
  },
  // ---------- Dinner ----------
  {
    id: "lemon-salmon",
    name: "Lemon Garlic Salmon with Broccoli",
    blurb: "Pan-seared salmon with garlic broccoli.",
    meals: ["dinner"],
    minutes: 25,
    base: { kcal: 700, p: 46, c: 14, f: 50 },
    ingredients: ["salmon", "broccoli", "garlic", "lemon", "olive-oil"],
    steps: [
      ["Sear the salmon.", "Season the salmon and sear skin-side down for 5 minutes."],
      ["Flip and add garlic.", "Flip, add garlic and cook 3 more minutes."],
      ["Finish with broccoli.", "Steam or sauté the broccoli and finish everything with lemon juice."],
    ],
    art: ["#FDEBE4", "#F8D6C8", "#EF7B5B"],
  },
  {
    id: "chicken-rice-bowl",
    name: "Chicken & Veggie Rice Bowl",
    blurb: "Ginger-garlic chicken with broccoli, carrot and rice.",
    meals: ["dinner", "lunch"],
    minutes: 30,
    base: { kcal: 720, p: 55, c: 84, f: 16 },
    ingredients: ["chicken-breast", "rice", "broccoli", "carrot", "garlic", "ginger"],
    steps: [
      ["Cook the rice.", "Cook the rice."],
      ["Cook the chicken.", "Pan-cook diced chicken with garlic and ginger for 8 minutes."],
      ["Add the vegetables.", "Add broccoli and carrot with a splash of water and steam for 4 minutes."],
      ["Assemble.", "Serve the chicken and vegetables over the rice."],
    ],
    art: ["#EEF6E3", "#DCEBC6", "#6DAE4A"],
  },
  {
    id: "chickpea-curry",
    name: "Turmeric Chickpea Curry",
    blurb: "Creamy tomato curry with turmeric and cumin, over rice.",
    meals: ["dinner", "lunch"],
    minutes: 35,
    base: { kcal: 710, p: 28, c: 112, f: 16 },
    ingredients: ["chickpeas", "tomato", "onion", "garlic", "turmeric", "cumin", "rice"],
    steps: [
      ["Cook the rice.", "Cook the rice and keep it warm."],
      ["Fry the spices.", "Fry onion, garlic, turmeric and cumin for 3 minutes."],
      ["Simmer the curry.", "Add chopped tomato and chickpeas and simmer 15 minutes."],
      ["Serve.", "Serve the curry over the rice."],
    ],
    art: ["#FFF0D2", "#F7DCA6", "#E5A02D"],
  },
  {
    id: "beef-skillet",
    name: "Beef & Pepper Skillet",
    blurb: "Savory minced beef with peppers in tomato paste.",
    meals: ["dinner"],
    minutes: 25,
    base: { kcal: 690, p: 48, c: 36, f: 38 },
    ingredients: ["minced-beef", "bell-pepper", "onion", "garlic", "tomato-paste"],
    steps: [
      ["Brown the beef.", "Brown the minced beef with onion and garlic for 8 minutes."],
      ["Add the pepper.", "Stir in tomato paste and chopped pepper."],
      ["Simmer.", "Simmer 10 minutes and serve hot."],
    ],
    art: ["#FBE6DF", "#F3CBBD", "#C9553D"],
  },
  {
    id: "lentil-dal",
    name: "Lentil Dal & Rice",
    blurb: "Golden turmeric dal with a tomato tadka.",
    meals: ["dinner"],
    minutes: 35,
    base: { kcal: 680, p: 36, c: 116, f: 8 },
    ingredients: ["lentils", "onion", "tomato", "turmeric", "cumin", "rice", "garlic"],
    steps: [
      ["Boil the lentils.", "Boil the lentils with turmeric until soft, about 20 minutes."],
      ["Make the tadka.", "Fry onion, garlic, cumin and tomato for the tadka."],
      ["Combine.", "Stir the tadka into the dal and serve over rice."],
    ],
    art: ["#FFF3CF", "#F8E29E", "#E9B21C"],
  },
  {
    id: "cauliflower-sabzi",
    name: "Cauliflower Potato Sabzi",
    blurb: "Dry-spiced cauliflower and potato with green chili.",
    meals: ["dinner", "lunch"],
    minutes: 30,
    base: { kcal: 520, p: 14, c: 76, f: 18 },
    ingredients: ["cauliflower", "potato", "onion", "tomato", "turmeric", "cumin", "green-chili", "olive-oil"],
    steps: [
      ["Start the base.", "Fry cumin and onion in olive oil until soft."],
      ["Add the vegetables.", "Add turmeric, tomato, green chili, potato and cauliflower."],
      ["Cook through.", "Cover and cook on low for 18 minutes until tender."],
    ],
    art: ["#F5F2E8", "#E9E3CC", "#B8A25A"],
  },
];


// Ek aam meal mein har ingredient ki miqdaar (gram). Recipe ke portion ke hisaab se scale hoti hai.
const PORTION_G: Record<string, number> = {
  "chicken-breast": 160, "bell-pepper": 90, broccoli: 115, garlic: 6, ginger: 5, rice: 80,
  "olive-oil": 10, "black-pepper": 1, eggs: 100, avocado: 80, tomato: 100, spinach: 60,
  lemon: 15, onion: 60, quinoa: 70, banana: 100, walnuts: 20, honey: 10, "greek-yogurt": 170,
  berries: 80, "sweet-potato": 150, paprika: 2, "green-chili": 5, chickpeas: 120, carrot: 80,
  cucumber: 80, lentils: 80, cumin: 2, apple: 150, "peanut-butter": 20, salmon: 150,
  "minced-beef": 150, "tomato-paste": 20, turmeric: 2, cauliflower: 120, potato: 120,
};

function roundGrams(g: number): number {
  return g < 20 ? Math.max(1, Math.round(g)) : Math.round(g / 5) * 5;
}

const LABELS = new Map(BASE_INGREDIENTS.map((i) => [i.id, i.label]));
const TAGS = new Map(BASE_INGREDIENTS.map((i) => [i.id, i.tags ?? []]));

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function designLocally(req: DesignRequest): DesignedRecipe[] {
  const have = new Set(req.have);
  const blocked = new Set<Tag>(req.blocked);
  const maxMissing = req.mode === "only" ? 0 : 2;

  const candidates: DesignedRecipe[] = [];
  for (const t of TEMPLATES) {
    if (!t.meals.includes(req.meal)) continue;
    if (req.maxMinutes !== null && t.minutes > req.maxMinutes) continue;
    // Diet/allergy ke khilaf koi ingredient ho to recipe nahi
    if (t.ingredients.some((id) => (TAGS.get(id) ?? []).some((tag) => blocked.has(tag)))) continue;

    // Meal ke target ke mutabiq portion
    const scale = clamp(req.targetKcal / t.base.kcal, 0.6, 1.6);
    const ingredients: DesignedIngredient[] = t.ingredients.map((id) => ({
      id,
      label: LABELS.get(id) ?? id,
      have: have.has(id),
      grams: roundGrams((PORTION_G[id] ?? 50) * scale),
    }));
    const used = ingredients.filter((i) => i.have).length;
    if (ingredients.length - used > maxMissing) continue;

    candidates.push({
      id: t.id,
      name: t.name,
      blurb: t.blurb,
      minutes: t.minutes,
      kcal: Math.round(t.base.kcal * scale),
      proteinG: Math.round(t.base.p * scale),
      carbsG: Math.round(t.base.c * scale),
      fatG: Math.round(t.base.f * scale),
      ingredients,
      used,
      total: ingredients.length,
      percent: Math.round((used / ingredients.length) * 100),
      steps: t.steps.map(([lead, text]) => ({ lead, text })),
      art: t.art,
    });
  }

  // Pehle jin me zyada cheezein ghar ki hon, phir jo target ke qareeb hon
  candidates.sort(
    (a, b) =>
      b.percent - a.percent ||
      Math.abs(a.kcal - req.targetKcal) - Math.abs(b.kcal - req.targetKcal),
  );

  // Shuffle: list ko ghuma kar agle 3 lo
  const n = candidates.length;
  if (n <= 3) return candidates;
  const start = (req.seed * 3) % n;
  return [0, 1, 2].map((i) => candidates[(start + i) % n]);
}
