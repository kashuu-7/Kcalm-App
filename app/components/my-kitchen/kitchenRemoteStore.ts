"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { userKey } from "../../lib/userStorage";
import * as api from "../../lib/api/kitchen";
import { ApiError } from "../../lib/api/client";
import type { KitchenCategory, KitchenItem, Food } from "../../lib/api/kitchen";

// ---------------------------------------------------------------------------
// Backend wali kitchen (sirf jab KITCHEN_API_ENABLED on ho).
//
// Chip ki pehchaan (key):
//   "food:<food_id>"  catalog ki cheez (kitchen mein ho ya na ho)
//   "item:<item_id>"  user ki apni (custom) cheez
//
// Qaide (handoff doc):
// - Untick = PATCH available=false, delete nahi.
// - Writes ek ek karke (serial) jate hain, apne aap dobara nahi bheje jate.
// - Jawab na aaye (network/5xx) to sirf GET se kitchen dobara parh lete hain.
// - Account badle to purane account ka jawab naye account par nahi lagta (epoch).
// ---------------------------------------------------------------------------

type Status = "loading" | "ready" | "error";

type State = {
  status: Status;
  foods: Food[];
  items: KitchenItem[];
  pending: string[]; // jin chips ka write chal raha hai
  stale: boolean; // pichli refresh fail hui, purana (isi account ka) data dikh raha hai
  notice: string | null; // user ko dikhane wala message
};

const INITIAL: State = {
  status: "loading",
  foods: [],
  items: [],
  pending: [],
  stale: false,
  notice: null,
};

let state: State = INITIAL;
let owner: string | null = null;
let epoch = 0;
let loading: Promise<void> | null = null;
let writes: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  emit();
}

// Dusra user login ho to sab saaf, aur purane requests ka jawab bekaar
function syncOwner() {
  const k = userKey("kitchen-remote");
  if (owner === k) return;
  owner = k;
  epoch++;
  state = INITIAL;
  loading = null;
  writes = Promise.resolve();
}

const mine = () => {
  const e = epoch;
  return () => e === epoch;
};

/* ---------------- Reads ---------------- */

function load(): Promise<void> {
  if (loading) return loading;
  const alive = mine();
  const hadData = state.status === "ready";
  if (!hadData) set({ status: "loading" });
  const p = (async () => {
    try {
      const [foods, items] = await Promise.all([api.fetchFoodCatalog(), api.fetchKitchenItems()]);
      if (!alive()) return;
      set({ foods, items, status: "ready", stale: false });
    } catch (e) {
      if (!alive()) return;
      // 503 ka matlab "kitchen khali" nahi: purana data rakho, warning dikhao
      if (hadData) set({ stale: true, notice: api.kitchenErrorMessage(e) });
      else set({ status: "error", notice: api.kitchenErrorMessage(e) });
    } finally {
      if (alive()) loading = null;
    }
  })();
  loading = p;
  return p;
}

/** Sirf kitchen items dobara lao (shopping list se transfer ke baad bhi yahi) */
export async function refreshKitchen(): Promise<void> {
  if (typeof window === "undefined") return;
  syncOwner();
  if (state.status !== "ready") return void (await load());
  const alive = mine();
  try {
    const items = await api.fetchKitchenItems();
    if (alive()) set({ items, stale: false });
  } catch (e) {
    if (alive()) set({ stale: true, notice: api.kitchenErrorMessage(e) });
  }
}

export function retryKitchen() {
  syncOwner();
  set({ notice: null });
  if (state.status === "ready") void refreshKitchen();
  else void load();
}

export function dismissKitchenNotice() {
  set({ notice: null });
}

/* ---------------- Helpers ---------------- */

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

function itemForKey(key: string): KitchenItem | undefined {
  if (key.startsWith("food:")) {
    const foodId = key.slice(5);
    return state.items.find((i) => i.food_id === foodId);
  }
  const id = key.slice(5);
  return state.items.find((i) => i.id === id);
}

function upsert(item: KitchenItem) {
  const rest = state.items.filter((i) => i.id !== item.id);
  set({ items: [...rest, item] });
}

function setPending(key: string, on: boolean) {
  const rest = state.pending.filter((k) => k !== key);
  set({ pending: on ? [...rest, key] : rest });
}

// Writes ki line: ek khatam ho to agla (user ke liye serial)
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = writes.then(fn, fn);
  writes = run.catch(() => undefined);
  return run;
}

/**
 * Ek chip ko available / unavailable karo. true = ho gaya.
 * Fail ho to screen wapas, aur jawab gum ho to kitchen dobara parho.
 */
async function applyAvailability(key: string, on: boolean): Promise<boolean> {
  if (state.pending.includes(key) || state.stale) return false;
  const alive = mine();
  const before = itemForKey(key);
  if (before && before.available === on) return true;
  if (!before && !on) return true;
  if (!before && !key.startsWith("food:")) return false;

  setPending(key, true);
  if (before) upsert({ ...before, available: on }); // pehle screen badlo

  try {
    await enqueue(async () => {
      if (!alive()) return;
      if (before) {
        const saved = await api.setItemAvailable(before.id, on);
        if (alive()) upsert(saved);
        return;
      }
      // Nayi catalog cheez. Pehle se thi aur unavailable thi to 200 + available=false aata hai.
      let saved = await api.addCatalogItem(key.slice(5));
      if (alive() && !saved.available) saved = await api.setItemAvailable(saved.id, true);
      if (alive()) upsert(saved);
    });
    return true;
  } catch (e) {
    if (!alive()) return false;
    if (before) upsert(before);
    set({ notice: api.kitchenErrorMessage(e) });
    const notFound = e instanceof ApiError && e.status === 404;
    if (api.isAmbiguous(e) || notFound) void refreshKitchen(); // sirf parhna, write dobara nahi
    return false;
  } finally {
    if (alive()) setPending(key, false);
  }
}

/* ---------------- Actions ---------------- */

export function toggleRemote(key: string) {
  const item = itemForKey(key);
  void applyAvailability(key, !(item?.available ?? false));
}

/** "All" / "None": sirf diye gaye chips (ek group). Bulk endpoint nahi, ek ek karke */
export async function setManyRemote(keys: string[], on: boolean) {
  const alive = mine();
  let failed = 0;
  for (const key of keys) {
    if (!alive()) return;
    const ok = await applyAvailability(key, on);
    if (!ok && itemForKey(key)?.available !== on) failed++;
  }
  if (alive() && failed > 0) {
    set({
      notice: `${failed} ingredient${failed === 1 ? "" : "s"} couldn't be updated. Please try again.`,
    });
  }
}

/** "Clear all" = sab untick (delete nahi; purchases aur custom cheezein rehti hain) */
export function clearRemote() {
  const keys = state.items
    .filter((i) => i.available)
    .map((i) => (i.food_id ? `food:${i.food_id}` : `item:${i.id}`));
  void setManyRemote(keys, false);
}

/**
 * Nayi cheez add karo. Catalog mein bilkul yahi naam ho to wahi tick hoti hai
 * (taake recipes match ho sakein), warna apni custom cheez banti hai.
 * Wapas: error message ya null.
 */
export async function addCustomRemote(name: string, category: KitchenCategory): Promise<string | null> {
  syncOwner();
  const clean = name.trim();
  if (!clean) return null;
  if (state.stale) return "Refresh your kitchen before adding ingredients.";

  const food = state.foods.find((f) => norm(f.name) === norm(clean));
  if (food) {
    const ok = await applyAvailability(`food:${food.id}`, true);
    return ok ? null : state.notice;
  }

  const alive = mine();
  const key = `new:${norm(clean)}`;
  if (state.pending.includes(key)) return null;
  setPending(key, true);
  try {
    await enqueue(async () => {
      if (!alive()) return;
      let saved = await api.addCustomItem(clean, category);
      // Pehle se thi magar untick thi: dobara tick karo
      if (alive() && !saved.available) saved = await api.setItemAvailable(saved.id, true);
      if (alive()) upsert(saved);
    });
    return null;
  } catch (e) {
    if (!alive()) return null;
    if (api.isAmbiguous(e)) void refreshKitchen();
    return api.kitchenErrorMessage(e);
  } finally {
    if (alive()) setPending(key, false);
  }
}

/** Shopping list mein naam se aisle ka andaza (sirf catalog ke bilkul same naam par) */
export function catalogCategoryForName(name: string): KitchenCategory | null {
  syncOwner();
  const food = state.foods.find((f) => norm(f.name) === norm(name));
  return food ? api.kitchenCategoryForFood(food.category) : null;
}

/** Recipe preview shuru karte waqt account pakadne ke liye */
export function kitchenOwnerCheck(): () => boolean {
  syncOwner();
  return mine();
}

/* ---------------- Hook ---------------- */

export type RemoteChip = {
  key: string;
  label: string;
  group: KitchenCategory;
  custom: boolean;
  linked: boolean; // catalog se juda (recipes mein ginta hai)
};

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const getSnapshot = () => {
  if (typeof window !== "undefined") syncOwner();
  return state;
};
const getServerSnapshot = () => INITIAL;

export function useRemoteKitchen(enabled: boolean) {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Page khulne par taaza kitchen
  useEffect(() => {
    if (enabled && state.status === "ready") void refreshKitchen();
  }, [enabled]);

  // Pehli baar (ya account badalne ke baad) poora load
  useEffect(() => {
    if (enabled && s.status === "loading" && !loading) void load();
  }, [enabled, s.status]);

  return useMemo(() => {
    const chips: RemoteChip[] = [];
    const ticked = new Set<string>();
    const seenFoods = new Set<string>();

    for (const f of s.foods) {
      seenFoods.add(f.id);
      chips.push({
        key: `food:${f.id}`,
        label: f.name,
        group: api.kitchenCategoryForFood(f.category),
        custom: false,
        linked: true,
      });
    }
    for (const i of s.items) {
      const key = i.food_id ? `food:${i.food_id}` : `item:${i.id}`;
      if (i.available) ticked.add(key);
      // Catalog mein na mili (ya custom) to kitchen ki apni snapshot se dikhao
      if (i.food_id && seenFoods.has(i.food_id)) continue;
      chips.push({
        key,
        label: i.name,
        group: i.category,
        custom: !i.food_id,
        linked: !!i.food_id,
      });
    }
    chips.sort((a, b) => a.label.localeCompare(b.label));

    const linkedAvailable = s.items.filter((i) => i.available && i.food_id).length;

    return {
      status: s.status,
      stale: s.stale,
      notice: s.notice,
      pending: new Set(s.pending),
      chips,
      ticked,
      availableCount: ticked.size,
      linkedAvailable,
    };
  }, [s]);
}
