"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bricolage_Grotesque } from "next/font/google";
import {
  Apple,
  Droplet,
  Egg,
  Leaf,
  Milk,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Shuffle,
  Snowflake,
  Sparkles,
  Sprout,
  Wheat,
  X,
  type LucideIcon,
} from "lucide-react";
import { useGrocery } from "../smart-grocery/groceryStore";
import { useTargets } from "../profile/useTargets";
import {
  CATEGORIES,
  blockedTags,
  followingLabels,
  isBlocked,
  type CategoryId,
} from "../../lib/kitchen/catalog";
import {
  MEALS,
  MEAL_SHARE,
  TIME_OPTIONS,
  type DesignMode,
  type Meal,
} from "../../lib/kitchen/designer";
import {
  designRecipes,
  kitchenErrorMessage,
  previewKitchenRecipes,
  type KitchenCategory,
  type KitchenPreviewRequest,
} from "../../lib/api/kitchen";
import { KITCHEN_API_ENABLED } from "../../lib/kitchen/flag";
import { fromBackend, fromDesigned, type KitchenRecipeView } from "../../lib/kitchen/recipeView";
import {
  addCustomIngredient,
  clearPantry,
  setIngredients,
  toggleIngredient,
  useKitchen,
} from "./kitchenStore";
import {
  addCustomRemote,
  clearRemote,
  dismissKitchenNotice,
  kitchenOwnerCheck,
  retryKitchen,
  setManyRemote,
  toggleRemote,
  useRemoteKitchen,
} from "./kitchenRemoteStore";
import { useDietRules } from "./useDietRules";
import IngredientCard, { type ChipView } from "./IngredientCard";
import CookPanel from "./CookPanel";
import RecipeCard from "./RecipeCard";
import ShoppingList from "./ShoppingList";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

// Local (flag off) groups
const LOCAL_ICONS: Record<CategoryId, LucideIcon> = {
  vegetables: Leaf,
  fruits: Apple,
  protein: Egg,
  dairy: Milk,
  grains: Wheat,
  legumes: Sprout,
  spices: Sparkles,
  oils: Droplet,
};

// Backend (flag on) groups: sirf wohi jo backend ki Kitchen category hain.
// Khali group nahi dikhta, taake catalog mein na hone wali cheezon ka group na lage.
const REMOTE_GROUPS: { id: KitchenCategory; label: string; icon: LucideIcon }[] = [
  { id: "produce", label: "Produce", icon: Leaf },
  { id: "meat_seafood", label: "Protein", icon: Egg },
  { id: "dairy", label: "Dairy", icon: Milk },
  { id: "grains", label: "Grains", icon: Wheat },
  { id: "pantry", label: "Pantry", icon: Droplet },
  { id: "frozen", label: "Frozen", icon: Snowflake },
  { id: "other", label: "Other", icon: Sparkles },
];

const PAGE_SIZE = 12;
const CUSTOM_HINT = "Your own item: tracked in your kitchen, not used to match recipes";

type Results = {
  cards: KitchenRecipeView[];
  meal: Meal;
  count: number;
  seed: number;
  total: number;
  req: KitchenPreviewRequest | null; // backend: "Show more" isi request se agla page
  notes: string[];
};

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-[8px] rounded-full h-[38px] px-[16px] text-[13px] cursor-pointer transition-colors duration-200 ${
        active
          ? "bg-[#ffffff] text-[#1d2a22]"
          : "text-[#5B665F]"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

export default function KitchenHome() {
  const backend = KITCHEN_API_ENABLED;
  const router = useRouter();
  const params = useSearchParams();
  const tab = params.get("tab") === "shopping" ? "shopping" : "kitchen";
  const goTab = (t: "kitchen" | "shopping") =>
    router.replace(t === "shopping" ? "/my-kitchen?tab=shopping" : "/my-kitchen", {
      scroll: false,
    });

  const { remaining } = useGrocery();
  const local = useKitchen();
  const remote = useRemoteKitchen(backend);
  const diets = useDietRules();
  const targets = useTargets();

  const blocked = useMemo(
    () => blockedTags(diets.diet, diets.allergens),
    [diets],
  );
  const following = useMemo(
    () => followingLabels(diets.diet, diets.allergens),
    [diets],
  );
  // Local: tick bhi ho aur diet mein allowed bhi
  const usableIds = useMemo(
    () =>
      local.ingredients
        .filter((i) => local.ticked.has(i.id) && !isBlocked(i, blocked))
        .map((i) => i.id),
    [local.ingredients, local.ticked, blocked],
  );

  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState<string>(backend ? "produce" : "vegetables");
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const [meal, setMeal] = useState<Meal>("lunch");
  const [time, setTime] = useState("30");
  const [mode, setMode] = useState<DesignMode>("only");
  const [designing, setDesigning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const runId = useRef(0);

  const share = MEAL_SHARE[meal];
  const aimKcal = Math.round((targets.calories * share) / 10) * 10;
  const aimProtein = Math.round(targets.proteinG * share);
  const maxMinutes = TIME_OPTIONS.find((t) => t.id === time)?.max ?? null;
  const tickedCount = backend ? remote.availableCount : usableIds.length;
  const locked = backend && (remote.stale || remote.status !== "ready");

  const scrollToResults = () =>
    requestAnimationFrame(() =>
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );

  /* ---------------- Recipes: local designer ---------------- */

  const runLocal = async (seed: number) => {
    if (usableIds.length < 3) {
      setMessage("Tick at least 3 ingredients first.");
      return;
    }
    setDesigning(true);
    setMessage(null);
    try {
      const recipes = await designRecipes({
        meal,
        maxMinutes,
        mode,
        have: usableIds,
        blocked: [...blocked],
        targetKcal: aimKcal,
        seed,
      });
      setResults({
        cards: recipes.map(fromDesigned),
        meal,
        count: usableIds.length,
        seed,
        total: recipes.length,
        req: null,
        notes: [],
      });
      scrollToResults();
    } catch {
      setMessage("Could not design recipes. Please try again.");
    } finally {
      setDesigning(false);
    }
  };

  /* ---------------- Recipes: backend preview ---------------- */

  const runBackend = async (more: boolean) => {
    if (!more && mode === "only" && remote.linkedAvailable === 0) {
      setMessage(
        remote.availableCount > 0
          ? "Your own added items can't be matched to recipes. Tick ingredients from the lists."
          : "Tick a few ingredients first.",
      );
      return;
    }
    const req: KitchenPreviewRequest =
      more && results?.req
        ? { ...results.req, offset: results.cards.length }
        : {
            meal_type: meal,
            max_total_time_minutes: maxMinutes ?? 240, // "45m+" = backend ki had (240)
            max_missing_ingredients: mode === "extras" ? 2 : 0,
            require_complete_nutrition: true,
            limit: PAGE_SIZE,
            offset: 0,
          };
    const mine = ++runId.current;
    const sameAccount = kitchenOwnerCheck();
    setDesigning(true);
    setMessage(null);
    try {
      const r = await previewKitchenRecipes(req);
      if (mine !== runId.current || !sameAccount()) return;
      const notes: string[] = [];
      if (!r.allergy_filtering_supported) {
        notes.push(
          `Recipes can't be filtered for: ${r.unsupported_allergies.join(", ")}. To keep you safe, none are shown.`,
        );
      }
      notes.push(r.quantity_limitation, r.allergy_limitation);
      const cards = r.items.map(fromBackend);
      setResults((prev) => ({
        cards: more && prev ? [...prev.cards, ...cards] : cards,
        meal: req.meal_type,
        count: remote.availableCount,
        seed: 0,
        total: r.total,
        req,
        notes,
      }));
      if (!more) scrollToResults();
    } catch (e) {
      if (mine !== runId.current || !sameAccount()) return;
      setMessage(kitchenErrorMessage(e));
    } finally {
      if (mine === runId.current) setDesigning(false);
    }
  };

  const onDesign = () => {
    if (designing) return;
    if (backend) void runBackend(false);
    else void runLocal(results?.seed ?? 0);
  };

  /* ---------------- Ingredient actions ---------------- */

  const onToggle = backend ? toggleRemote : toggleIngredient;
  const onMany = (ids: string[], on: boolean) =>
    backend ? void setManyRemote(ids, on) : setIngredients(ids, on);
  const onClear = backend ? clearRemote : clearPantry;

  const onAdd = async () => {
    const name = newName.trim();
    if (!name || addBusy) return;
    if (!backend) {
      addCustomIngredient(name, newCat as CategoryId);
      setNewName("");
      setAdding(false);
      return;
    }
    setAddBusy(true);
    setAddError(null);
    const err = await addCustomRemote(name, newCat as KitchenCategory);
    setAddBusy(false);
    if (err) {
      setAddError(err);
      return;
    }
    setNewName("");
    setAdding(false);
  };

  /* ---------------- Groups ---------------- */

  const q = query.trim().toLowerCase();
  const pick = (items: ChipView[]) =>
    q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items;

  const groups = backend
    ? REMOTE_GROUPS.map((g) => {
        const items: ChipView[] = remote.chips
          .filter((c) => c.group === g.id)
          .map((c) => ({
            id: c.key,
            label: c.label,
            blocked: false, // diet/allergy filter backend recipes par lagata hai
            hint: c.custom ? CUSTOM_HINT : undefined,
          }));
        return { id: g.id as string, label: g.label, icon: g.icon, items, shown: pick(items) };
      })
    : CATEGORIES.map((c) => {
        const items: ChipView[] = local.ingredients
          .filter((i) => i.cat === c.id)
          .map((i) => ({ id: i.id, label: i.label, blocked: isBlocked(i, blocked) }));
        return { id: c.id as string, label: c.label, icon: LOCAL_ICONS[c.id], items, shown: pick(items) };
      });
  const visibleGroups = groups.filter((g) => g.shown.length > 0);
  const ticked = backend ? remote.ticked : local.ticked;
  const addOptions = backend
    ? REMOTE_GROUPS.map((g) => ({ id: g.id as string, label: g.label }))
    : CATEGORIES.map((c) => ({ id: c.id as string, label: c.label }));

  const mealLabel = MEALS.find((m) => m.id === results?.meal)?.label ?? "";
  const canShowMore = backend && !!results && results.cards.length < results.total;

  /* ---------------- Kitchen tab body ---------------- */

  let kitchenBody: ReactNode;
  if (backend && remote.status === "loading") {
    kitchenBody = (
      <p className="bg-[#ffffff] border border-[#1d2a2214] rounded-[20px] p-[18px] text-[14px] text-[#8E978F]">
        Loading your kitchen…
      </p>
    );
  } else if (backend && remote.status === "error") {
    kitchenBody = (
      <div className="bg-[#ffffff] border border-[#1d2a2214] rounded-[20px] p-[18px] text-[14px] text-[#B75D3B] flex items-center justify-between gap-[12px] flex-wrap">
        <span>{remote.notice ?? "Couldn't load your kitchen."}</span>
        <button
          type="button"
          onClick={retryKitchen}
          className="inline-flex items-center gap-[6px] rounded-full border border-[#1d2a2214] h-[36px] px-[14px] text-[13px] text-[#1D2A22] cursor-pointer hover:border-[#4E9E5C]"
        >
          <RefreshCw size={14} />
          Try again
        </button>
      </div>
    );
  } else if (visibleGroups.length === 0) {
    kitchenBody = (
      <p className="bg-[#ffffff] border border-[#1d2a2214] rounded-[20px] p-[18px] text-[14px] text-[#8E978F]">
        {q
          ? <>No ingredient matches &quot;{query.trim()}&quot;. Use Add ingredient to create it.</>
          : "No ingredients yet. Use Add ingredient to start your kitchen."}
      </p>
    );
  } else {
    kitchenBody = (
      <div className="grid grid-cols-2 max-[1280px]:grid-cols-1 gap-[16px]">
        {visibleGroups.map((g) => (
          <IngredientCard
            key={g.id}
            icon={g.icon}
            label={g.label}
            items={g.items}
            shown={g.shown}
            ticked={ticked}
            pending={backend ? remote.pending : undefined}
            locked={locked}
            onToggle={onToggle}
            onMany={onMany}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-[18px] animate-[viewin_.5s_var(--ease)]">
      <div
        role="tablist"
        aria-label="My Kitchen"
        className="inline-flex w-fit gap-[2px] rounded-full bg-[#f2f5f2] p-[3px]"
      >
        <TabButton
          active={tab === "kitchen"}
          onClick={() => goTab("kitchen")}
          icon={<Package size={15} />}
        >
          In my kitchen · {tickedCount}
        </TabButton>
        <TabButton
          active={tab === "shopping"}
          onClick={() => goTab("shopping")}
          icon={<ShoppingCart size={15} />}
        >
          Shopping list · {remaining}
        </TabButton>
      </div>

      <div className="items-start grid grid-cols-[minmax(0,1fr)_320px] max-[1100px]:grid-cols-1 gap-[18px]">
        <div className="grid gap-[16px] min-w-0">
          {tab === "shopping" ? (
            <ShoppingList />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-[10px]">
                <label className="flex-1 min-w-[220px] flex items-center gap-[10px] bg-[#ffffff] border border-[#1d2a2214] rounded-full h-[44px] px-[16px]">
                  <Search size={16} className="text-[#8E978F] flex-none" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find an ingredient..."
                    aria-label="Find an ingredient"
                    className="flex-1 min-w-0 bg-transparent outline-none text-[14px]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAdding((a) => !a);
                    setAddError(null);
                  }}
                  disabled={locked}
                  aria-expanded={adding}
                  className="inline-flex items-center gap-[7px] rounded-full border border-[#1d2a2214] bg-[#ffffff] h-[44px] px-[16px] text-[13px] cursor-pointer hover:border-[#4E9E5C] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus size={15} />
                  Add ingredient
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  disabled={locked}
                  className="inline-flex items-center gap-[7px] rounded-full border border-[#1d2a2214] bg-[#ffffff] h-[44px] px-[16px] text-[13px] cursor-pointer hover:border-[#4E9E5C] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <X size={15} />
                  Clear all
                </button>
              </div>

              {backend && remote.status === "ready" && remote.notice && (
                <div
                  role="status"
                  className="flex items-center justify-between gap-[12px] flex-wrap rounded-[16px] bg-[#FFF4EE] border border-[#F2A07E55] px-[14px] py-[10px] text-[13px] text-[#B75D3B]"
                >
                  <span>
                    {remote.notice}
                    {remote.stale ? " Showing your last saved kitchen." : ""}
                  </span>
                  <span className="flex items-center gap-[10px]">
                    {remote.stale && (
                      <button
                        type="button"
                        onClick={retryKitchen}
                        className="inline-flex items-center gap-[5px] text-[#1D2A22] cursor-pointer underline"
                      >
                        <RefreshCw size={13} />
                        Refresh
                      </button>
                    )}
                    {!remote.stale && (
                      <button
                        type="button"
                        onClick={dismissKitchenNotice}
                        aria-label="Dismiss"
                        className="cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </span>
                </div>
              )}

              {adding && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void onAdd();
                  }}
                  className="grid gap-[8px] bg-[#ffffff] border border-[#1d2a2214] rounded-[20px] p-[14px]"
                >
                  <div className="flex flex-wrap items-center gap-[10px]">
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Ingredient name, e.g. Mushroom soup"
                      aria-label="New ingredient name"
                      maxLength={40}
                      className="flex-1 min-w-[180px] h-[40px] rounded-full border border-[#1d2a2224] bg-transparent px-[14px] text-[14px] outline-none focus:border-[#4E9E5C]"
                    />
                    <select
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value)}
                      aria-label="Category"
                      className="h-[40px] rounded-full border border-[#1d2a2224] bg-transparent px-[12px] text-[13px] outline-none"
                    >
                      {addOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={!newName.trim() || addBusy}
                      className="rounded-full bg-[#2E6B3E] text-white h-[40px] px-[18px] text-[13px] font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {addBusy ? "Adding…" : "Add"}
                    </button>
                  </div>
                  {addError && (
                    <p role="alert" className="text-[12.5px] text-[#B75D3B] px-[4px]">
                      {addError}
                    </p>
                  )}
                </form>
              )}

              {kitchenBody}
            </>
          )}
        </div>

        <CookPanel
          meal={meal}
          onMeal={setMeal}
          time={time}
          onTime={setTime}
          mode={mode}
          onMode={setMode}
          aimKcal={aimKcal}
          aimProtein={aimProtein}
          dayProtein={Math.round(targets.proteinG)}
          backend={backend}
          following={following}
          tickedCount={tickedCount}
          dayKcal={targets.calories}
          designing={designing}
          message={message}
          onDesign={onDesign}
        />
      </div>

      {results && (
        <section ref={resultsRef} className="grid gap-[14px] scroll-mt-[16px]">
          <div className="flex items-end justify-between gap-[12px] flex-wrap">
            <div>
              <p className="font-mono text-[11px] tracking-[.1em] uppercase text-[#8E978F]">
                {mealLabel} · from {results.count} ingredients
                {backend ? ` · ${results.total} match${results.total === 1 ? "" : "es"}` : ""}
              </p>
              <h2
                className={`${bricolage.className} text-[26px] font-semibold tracking-[-.03em] leading-[1.1] mt-[4px]`}
              >
                Recipes from your kitchen
              </h2>
            </div>
            {!backend && (
              <button
                type="button"
                onClick={() => void runLocal(results.seed + 1)}
                disabled={designing}
                className="inline-flex items-center gap-[7px] rounded-full border border-[#1d2a2214] bg-[#ffffff] h-[40px] px-[16px] text-[13px] cursor-pointer hover:border-[#4E9E5C] disabled:opacity-60"
              >
                <Shuffle size={14} />
                Shuffle
              </button>
            )}
          </div>

          {results.cards.length === 0 ? (
            <p className="bg-[#ffffff] border border-[#1d2a2214] rounded-[20px] p-[18px] text-[14px] text-[#5B665F]">
              No recipe fits right now. Try &quot;Up to 2 extras&quot;, a longer time,
              or tick a few more ingredients.
            </p>
          ) : (
            <div className="grid grid-cols-3 max-[1100px]:grid-cols-2 max-[740px]:grid-cols-1 gap-[16px]">
              {results.cards.map((r) => (
                <RecipeCard key={r.key} recipe={r} meal={results.meal} />
              ))}
            </div>
          )}

          {canShowMore && (
            <button
              type="button"
              onClick={() => void runBackend(true)}
              disabled={designing}
              className="justify-self-center inline-flex items-center gap-[7px] rounded-full border border-[#1d2a2214] bg-[#ffffff] h-[40px] px-[18px] text-[13px] cursor-pointer hover:border-[#4E9E5C] disabled:opacity-60"
            >
              {designing ? "Loading…" : "Show more recipes"}
            </button>
          )}

          {results.notes.length > 0 && (
            <ul className="grid gap-[4px] text-[12px] text-[#8E978F]">
              {results.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
