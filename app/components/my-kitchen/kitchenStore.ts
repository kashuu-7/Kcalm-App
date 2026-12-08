"use client";

import { useMemo, useSyncExternalStore } from "react";
import { userKey } from "../../lib/userStorage";
import {
  BASE_INGREDIENTS,
  DEFAULT_TICKED,
  type CategoryId,
  type Ingredient,
} from "../../lib/kitchen/catalog";

// Pantry (jo cheezein ghar mein hain) har user ke liye browser mein save hoti hai.
// Backend ka kitchen API aane par load/save yahin badlenge, baqi page nahi.

type CustomItem = { id: string; label: string; cat: CategoryId };
type State = { ticked: string[]; custom: CustomItem[]; cleared: string[] };

const INITIAL_STATE: State = { ticked: DEFAULT_TICKED, custom: [], cleared: [] };

let state: State = INITIAL_STATE;
let loadedKey: string | null = null;
const listeners = new Set<() => void>();

const storageKey = () => userKey("kitchen-pantry");

function readSaved(key: string): State {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<State>;
    const ticked = Array.isArray(parsed.ticked)
      ? parsed.ticked.filter((x): x is string => typeof x === "string")
      : DEFAULT_TICKED;
    const custom = Array.isArray(parsed.custom)
      ? parsed.custom.filter(
          (c): c is CustomItem =>
            !!c && typeof c.id === "string" && typeof c.label === "string" && typeof c.cat === "string",
        )
      : [];
    const cleared = Array.isArray(parsed.cleared)
      ? parsed.cleared.filter((x): x is string => typeof x === "string")
      : [];
    return { ticked, custom, cleared };
  } catch {
    return INITIAL_STATE;
  }
}

// Account badalne par naye user ka data lo
function syncOwner() {
  const key = storageKey();
  if (loadedKey === key) return;
  loadedKey = key;
  state = readSaved(key);
}

function emit() {
  listeners.forEach((l) => l());
}

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(storageKey(), JSON.stringify(state));
  } catch {
    /* storage full ho to bhi app chalti rahe */
  }
  emit();
}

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
const getServerSnapshot = () => INITIAL_STATE;

/* ---------------- Actions ---------------- */

export function toggleIngredient(id: string) {
  syncOwner();
  const has = state.ticked.includes(id);
  set({
    ...state,
    ticked: has ? state.ticked.filter((x) => x !== id) : [...state.ticked, id],
  });
}

export function setIngredients(ids: string[], on: boolean) {
  syncOwner();
  const wanted = new Set(ids);
  const rest = state.ticked.filter((x) => !wanted.has(x));
  set({ ...state, ticked: on ? [...rest, ...ids] : rest });
}

export function clearPantry() {
  syncOwner();
  set({ ...state, ticked: [] });
}

export function addCustomIngredient(label: string, cat: CategoryId) {
  syncOwner();
  const name = label.trim();
  if (!name) return;
  const existing = [...BASE_INGREDIENTS, ...state.custom].find(
    (i) => i.label.toLowerCase() === name.toLowerCase(),
  );
  if (existing) {
    // Pehle se hai: bas tick kar do
    if (!state.ticked.includes(existing.id)) {
      set({ ...state, ticked: [...state.ticked, existing.id] });
    }
    return;
  }
  const id = `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
  set({
    ...state,
    ticked: [...state.ticked, id],
    custom: [...state.custom, { id, label: name, cat }],
  });
}

export function removeCustomIngredient(id: string) {
  syncOwner();
  set({
    ...state,
    ticked: state.ticked.filter((x) => x !== id),
    custom: state.custom.filter((c) => c.id !== id),
  });
}

/* ---------------- Shopping list se judi cheezein ---------------- */

const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// "Cooked Rice" -> Rice, "Chicken Breast" -> Chicken breast. Na mile to null.
export function findIngredientByName(name: string): Ingredient | null {
  syncOwner();
  const target = normName(name);
  if (target.length < 2) return null;
  const custom: Ingredient[] = state.custom.map((c) => ({ ...c, custom: true }));
  let best: { item: Ingredient; score: number; len: number } | null = null;
  for (const item of [...BASE_INGREDIENTS, ...custom]) {
    const label = normName(item.label);
    let score = -1;
    if (label === target) score = 0;
    else if (label.length >= 3 && target.includes(label)) score = 1;
    else if (target.length >= 3 && label.includes(target)) score = 2;
    if (score < 0) continue;
    if (!best || score < best.score || (score === best.score && label.length < best.len)) {
      best = { item, score, len: label.length };
    }
  }
  return best ? best.item : null;
}

// Shopping list me kuch "bought" hua: ye cheez kitchen me bhi aa jaye
export function tickByName(name: string, fallbackCat: CategoryId) {
  const found = findIngredientByName(name);
  if (!found) {
    addCustomIngredient(name, fallbackCat);
    return;
  }
  if (!state.ticked.includes(found.id)) {
    set({ ...state, ticked: [...state.ticked, found.id] });
  }
}

// "Clear bought": bought items list se hat jate hain (backend me wo bought hi rehte hain)
export function hideShoppingItems(ids: string[]) {
  syncOwner();
  set({ ...state, cleared: [...new Set([...state.cleared, ...ids])] });
}

/* ---------------- Hook ---------------- */

export function useKitchen() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => {
    const custom: Ingredient[] = s.custom.map((c) => ({ ...c, custom: true }));
    return {
      ticked: new Set(s.ticked),
      cleared: new Set(s.cleared),
      ingredients: [...BASE_INGREDIENTS, ...custom],
    };
  }, [s.ticked, s.custom, s.cleared]);
}
