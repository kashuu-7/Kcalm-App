"use client";

import { useEffect, useRef, useState } from "react";
import { Bricolage_Grotesque } from "next/font/google";
import { ArrowLeft, ChevronRight, Minus, Plus, Search, X } from "lucide-react";
import type { Snack } from "../dashboard/MealsContext";
import {
  fetchFoodPortion,
  searchFoods,
  type FoodHit,
  type FoodPortion,
} from "../../lib/api/meals";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

type AddSnackProps = {
  options: Snack[]; // search khali ho to "Quick picks"
  when: string; // "today", "yesterday" ...
  onPick: (snack: Snack) => void;
  onClose: () => void;
};

type View = "search" | "food" | "custom";

const round = (n: number) => Math.round(n);

/** Macro chips aur kcal: purane design wale */
function SnackRow({ snack, onClick }: { snack: Snack; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-[14px] items-center p-2.5 rounded-2xl border-[1.5px] border-[#1d2a2214] text-left w-full cursor-pointer transition-all duration-200 hover:bg-[#E9F6EC] hover:border-[#4E9E5C] "
    >
      <span>
        <b className="text-[15px] block ">{snack.name}</b>
        <MacroChips p={snack.p} c={snack.c} f={snack.f} />
      </span>
      <span>
        <b className="text-[15px] block tabular-nums ">{snack.kcal}</b>
        <small className="text-[12.5px] text-[#8E978F] ">kcal</small>
      </span>
    </button>
  );
}

function MacroChips({ p, c, f }: { p: number; c: number; f: number }) {
  return (
    <span className="mt-[6px] flex gap-[5px] flex-wrap ">
      <span className="bg-[#e9f6ec] text-[#2e6b3e] text-[11px] py-[3px] px-[8px] rounded-[999px] ">
        {p}g P
      </span>
      <span className="bg-[#E7F3FC] text-[#2B6A93] text-[11px] py-[3px] px-[8px] rounded-[999px] ">
        {c}g C
      </span>
      <span className="bg-[#FFEFE7] text-[#A4502B] text-[11px] py-[3px] px-[8px] rounded-[999px] ">
        {f}g F
      </span>
    </span>
  );
}

const inputClass =
  "w-full h-[44px] rounded-[14px] border-[1.5px] border-[#1d2a2224] bg-white px-[14px] text-[14.5px] outline-none transition-colors duration-200 focus:border-[#4E9E5C]";

const primaryClass =
  "w-full h-[46px] rounded-[999px] bg-[#2E6B3E] text-white text-[15px] font-semibold cursor-pointer transition-opacity duration-200 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed";

export default function AddSnack({
  options,
  when,
  onPick,
  onClose,
}: AddSnackProps) {
  const [view, setView] = useState<View>("search");

  // Search
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<FoodHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const seq = useRef(0);

  // Chuna hua food
  const [food, setFood] = useState<FoodPortion | null>(null);
  const [foodError, setFoodError] = useState<string | null>(null);
  const [serving, setServing] = useState(0);
  const [count, setCount] = useState(1);

  // Apna item
  const [custom, setCustom] = useState({ name: "", kcal: "", p: "", c: "", f: "" });
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // Likhte waqt: khali ho to list saaf, warna "Searching…"
  function onQuery(v: string) {
    setQuery(v);
    if (!v.trim()) {
      seq.current++; // purana jawab aaye to bhi na dikhe
      setHits([]);
      setSearching(false);
      setSearchError(null);
    } else {
      setSearching(true);
    }
  }

  // Search: 350 ms ruk kar, sirf aakhri jawab rakho
  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const id = ++seq.current;
    const t = setTimeout(() => {
      searchFoods(q)
        .then((list) => {
          if (id !== seq.current) return;
          setHits(list);
          setSearchError(null);
        })
        .catch(() => {
          if (id !== seq.current) return;
          setHits([]);
          setSearchError("Couldn't search foods. Try again, or add your own.");
        })
        .finally(() => {
          if (id === seq.current) setSearching(false);
        });
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  async function openFood(hit: FoodHit) {
    setView("food");
    setFood(null);
    setFoodError(null);
    setServing(0);
    setCount(1);
    try {
      setFood(await fetchFoodPortion(hit.id));
    } catch {
      setFoodError(`Couldn't load ${hit.name}.`);
    }
  }

  const grams = food ? food.servings[serving].grams * count : 0;
  const foodSnack: Snack | null = food
    ? {
        id: food.id,
        name: food.name,
        kcal: round((food.per100.kcal * grams) / 100),
        p: round((food.per100.p * grams) / 100),
        c: round((food.per100.c * grams) / 100),
        f: round((food.per100.f * grams) / 100),
        foodId: food.id,
        grams,
      }
    : null;

  function addCustom() {
    const name = custom.name.trim();
    const num = (v: string) => {
      const t = v.trim().replace(",", ".");
      if (!t) return 0;
      const n = Number(t);
      return Number.isFinite(n) && n >= 0 ? n : NaN;
    };
    const kcal = num(custom.kcal);
    const p = num(custom.p);
    const c = num(custom.c);
    const f = num(custom.f);
    if (!name) return setCustomError("Enter a name.");
    if (!custom.kcal.trim() || Number.isNaN(kcal)) return setCustomError("Enter the calories.");
    if ([p, c, f].some(Number.isNaN)) return setCustomError("Macros must be numbers.");
    onPick({ id: `custom-${Date.now()}`, name, kcal: round(kcal), p: round(p), c: round(c), f: round(f) });
  }

  const back = (
    <button
      type="button"
      onClick={() => setView("search")}
      className="inline-flex items-center gap-[6px] text-[13px] text-[#2E6B3E] font-medium mb-[12px] cursor-pointer hover:underline"
    >
      <ArrowLeft size={14} /> Back to search
    </button>
  );

  return (
    <div
      className="fixed inset-0 bg-[#1d2a22]/[0.28] backdrop-blur-[4px] z-[90] grid place-items-center p-4 animate-[fade_250ms]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add a snack"
        className="bg-white rounded-[26px] shadow-[var(--shadow-lg)] w-[min(560px,100%)] max-h-[86vh] overflow-auto p-6 max-sm:p-[18px] animate-[popin_350ms_var(--ease)]"
      >
        <div className="flex items-start gap-[12px] mb-[16px]">
          <div>
            <h3
              className={`${bricolage.className} text-[17px] font-semibold tracking-[-.02em] leading-[1.1] text-balance`}
            >
              Add a snack
            </h3>
            <p className="text-[13.5px] text-[#8E978F] mt-[4px]">
              Logged straight to {when}. Remaining calories update instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="ml-auto w-[34px] h-[34px] rounded-[50%] border border-[#1d2a2224] grid place-items-center bg-[#ffffff] flex-none transition-colors duration-200 hover:bg-[#f2f5f2] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {view === "search" && (
          <>
            <label className="relative block mb-[14px]">
              <span className="sr-only">Search foods</span>
              <Search
                size={16}
                className="absolute left-[14px] top-1/2 -translate-y-1/2 text-[#8E978F]"
              />
              <input
                autoFocus
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                placeholder="Search foods, e.g. banana"
                className={`${inputClass} pl-[38px]`}
              />
            </label>

            {!query.trim() ? (
              <>
                <p className="text-[12px] uppercase tracking-[.08em] text-[#8E978F] mb-[8px]">
                  Quick picks
                </p>
                <div className="grid gap-[10px]">
                  {options.map((snack) => (
                    <SnackRow key={snack.id} snack={snack} onClick={() => onPick(snack)} />
                  ))}
                </div>
              </>
            ) : searching ? (
              <p className="text-[13.5px] text-[#8E978F] py-[18px] text-center" role="status">
                Searching…
              </p>
            ) : searchError ? (
              <p className="text-[13.5px] text-[#A4502B] py-[12px]">{searchError}</p>
            ) : hits.length === 0 ? (
              <p className="text-[13.5px] text-[#8E978F] py-[12px]">
                No match for “{query.trim()}”. Try another word, or add your own.
              </p>
            ) : (
              <div className="grid gap-[8px]">
                {hits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => void openFood(hit)}
                    className="flex items-center gap-[12px] p-2.5 rounded-2xl border-[1.5px] border-[#1d2a2214] text-left w-full cursor-pointer transition-all duration-200 hover:bg-[#E9F6EC] hover:border-[#4E9E5C]"
                  >
                    <span className="min-w-0">
                      <b className="text-[15px] block truncate">{hit.name}</b>
                      <small className="text-[12.5px] text-[#8E978F] capitalize">
                        {hit.category.replace(/_/g, " ")}
                      </small>
                    </span>
                    <span className="ml-auto text-[#8e978f]">
                      <ChevronRight size={15} />
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setCustomError(null);
                setCustom((c) => ({ ...c, name: c.name || query.trim() }));
                setView("custom");
              }}
              className="mt-[14px] text-[13.5px] text-[#2E6B3E] font-medium cursor-pointer hover:underline"
            >
              Can&apos;t find it? Add your own
            </button>
          </>
        )}

        {view === "food" && (
          <>
            {back}
            {foodError ? (
              <p className="text-[13.5px] text-[#A4502B] py-[12px]">{foodError}</p>
            ) : !food || !foodSnack ? (
              <p className="text-[13.5px] text-[#8E978F] py-[18px] text-center" role="status">
                Loading…
              </p>
            ) : !food.complete ? (
              <p className="text-[13.5px] text-[#A4502B] py-[12px]">
                {food.name} has no full nutrition yet. Add it as your own item instead.
              </p>
            ) : (
              <div className="grid gap-[14px]">
                <div className="p-[14px] rounded-2xl bg-[#F6F8F5] border border-[#1d2a2214]">
                  <div className="flex items-start gap-[12px]">
                    <span className="min-w-0">
                      <b className="text-[16px] block">{food.name}</b>
                      <MacroChips p={foodSnack.p} c={foodSnack.c} f={foodSnack.f} />
                    </span>
                    <span className="ml-auto text-right">
                      <b className="text-[18px] block tabular-nums">{foodSnack.kcal}</b>
                      <small className="text-[12.5px] text-[#8E978F]">kcal</small>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-[10px] items-end">
                  <label className="block">
                    <span className="text-[12.5px] text-[#5d6a61] block mb-[6px]">Serving</span>
                    <select
                      value={serving}
                      onChange={(e) => setServing(Number(e.target.value))}
                      className={inputClass}
                    >
                      {food.servings.map((s, i) => (
                        <option key={`${s.name}-${i}`} value={i}>
                          {s.name} · {round(s.grams)} g
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex items-center gap-[6px] h-[44px]">
                    <button
                      type="button"
                      aria-label="Less"
                      disabled={count <= 0.5}
                      onClick={() => setCount((n) => Math.max(0.5, n - 0.5))}
                      className="w-[36px] h-[36px] rounded-[50%] border border-[#1d2a2224] grid place-items-center cursor-pointer disabled:opacity-40"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="w-[34px] text-center tabular-nums font-semibold" aria-live="polite">
                      {count}
                    </span>
                    <button
                      type="button"
                      aria-label="More"
                      disabled={count >= 10}
                      onClick={() => setCount((n) => Math.min(10, n + 0.5))}
                      className="w-[36px] h-[36px] rounded-[50%] bg-[#2E6B3E] text-white grid place-items-center cursor-pointer disabled:opacity-40"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>

                <button type="button" onClick={() => onPick(foodSnack)} className={primaryClass}>
                  Add to {when} · {round(grams)} g
                </button>
              </div>
            )}
          </>
        )}

        {view === "custom" && (
          <>
            {back}
            <div className="grid gap-[10px]">
              <label className="block">
                <span className="text-[12.5px] text-[#5d6a61] block mb-[6px]">Name</span>
                <input
                  autoFocus
                  value={custom.name}
                  onChange={(e) => setCustom({ ...custom, name: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-[12.5px] text-[#5d6a61] block mb-[6px]">Calories (kcal)</span>
                <input
                  inputMode="decimal"
                  value={custom.kcal}
                  onChange={(e) => setCustom({ ...custom, kcal: e.target.value })}
                  className={inputClass}
                />
              </label>
              <div className="grid grid-cols-3 gap-[8px]">
                {(
                  [
                    ["p", "Protein (g)"],
                    ["c", "Carbs (g)"],
                    ["f", "Fat (g)"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="block">
                    <span className="text-[12.5px] text-[#5d6a61] block mb-[6px]">{label}</span>
                    <input
                      inputMode="decimal"
                      placeholder="0"
                      value={custom[k]}
                      onChange={(e) => setCustom({ ...custom, [k]: e.target.value })}
                      className={inputClass}
                    />
                  </label>
                ))}
              </div>
              {customError && (
                <p className="text-[13px] text-[#A4502B]" role="alert">
                  {customError}
                </p>
              )}
              <button type="button" onClick={addCustom} className={`${primaryClass} mt-[4px]`}>
                Add to {when}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
