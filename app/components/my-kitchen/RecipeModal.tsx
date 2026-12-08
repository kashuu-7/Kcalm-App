"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";
import { Clock, Play, X } from "lucide-react";
import type { KitchenRecipeView } from "../../lib/kitchen/recipeView";
import type { DesignedIngredient, DesignedStep, Meal } from "../../lib/kitchen/designer";
import { fetchRecipeDetail } from "../../lib/api/kitchen";
import { KITCHEN_API_ENABLED } from "../../lib/kitchen/flag";
import { AddToPlanStatus, useAddToPlan } from "./AddToPlan";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

const PHASE_LABEL: Record<string, string> = {
  prep: "Prep.",
  cook: "Cook.",
  rest: "Rest.",
  assemble: "Assemble.",
  serve: "Serve.",
};

type Detail = { ingredients: DesignedIngredient[]; steps: DesignedStep[] };

const num = (n: number | null, unit: string) => (n === null ? "—" : `${n}${unit}`);

// Recipe ka popup: ingredients (gram ke saath) aur steps, jaisa boss ke design mein hai.
// Native <dialog> use hota hai (SearchPalette ki tarah): Esc, bahar click aur focus apne aap.
// Backend recipe ho to ingredients/steps GET /recipes/{id} se aate hain.
export default function RecipeModal({
  recipe,
  meal,
  onClose,
}: {
  recipe: KitchenRecipeView;
  meal: Meal;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const canPlan = KITCHEN_API_ENABLED && !!recipe.recipeId;
  const plan = useAddToPlan(canPlan ? recipe.recipeId : null, meal);
  const [fetched, setFetched] = useState<Detail | null>(null);
  const [failed, setFailed] = useState(false);

  const inline: Detail | null =
    recipe.ingredients && recipe.steps
      ? { ingredients: recipe.ingredients, steps: recipe.steps }
      : null;
  const detail = inline ?? fetched;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // Popup khula ho to peeche ka page scroll na ho
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (recipe.ingredients || !recipe.recipeId) return;
    let cancelled = false;
    const missing = new Set(recipe.missing.map((m) => m.id));
    fetchRecipeDetail(recipe.recipeId)
      .then((d) => {
        if (cancelled) return;
        const servings = d.servings > 0 ? d.servings : 1;
        setFetched({
          ingredients: [...d.ingredients]
            .sort((a, b) => a.position - b.position)
            .map((i, idx) => ({
              id: `${i.food_id}-${idx}`,
              label: i.food_name,
              have: !missing.has(i.food_id),
              grams: Math.round(i.quantity_grams / servings),
            })),
          steps: [...d.steps]
            .sort((a, b) => a.position - b.position)
            .map((s) => ({ lead: PHASE_LABEL[s.phase] ?? "", text: s.instruction })),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [recipe]);

  const cookHref = recipe.recipeId
    ? `/recipe-player?recipe=${encodeURIComponent(recipe.recipeId)}`
    : "/recipe-player";

  return (
    <dialog
      ref={ref}
      aria-labelledby={`recipe-title-${recipe.key}`}
      onClose={onClose}
      onClick={(e) => {
        // Sirf andhere (backdrop) par click se band ho, popup ke andar click se nahi
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(560px,calc(100vw-32px))] max-h-[calc(100vh-48px)] overflow-y-auto rounded-[28px] border-0 bg-white p-0 text-[#1D2A22] shadow-[0_30px_60px_-20px_rgba(29,42,34,0.4)] backdrop:bg-[#1d2a22]/35 backdrop:backdrop-blur-[4px]"
    >
      <div className="p-[26px]">
        <header className="flex items-start justify-between gap-[16px]">
          <div className="min-w-0">
            <h2
              id={`recipe-title-${recipe.key}`}
              className={`${bricolage.className} text-[22px] font-semibold tracking-[-.03em] leading-[1.15]`}
            >
              {recipe.name}
            </h2>
            <p className="text-[13.5px] text-[#8E978F] mt-[6px]">{recipe.blurb}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipe"
            className="flex-none w-[38px] h-[38px] rounded-full border border-[#1d2a2224] grid place-items-center cursor-pointer hover:border-[#4E9E5C]"
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex flex-wrap gap-[6px] mt-[16px] font-mono text-[11.5px]">
          <span className="rounded-full bg-[#FFEFE7] text-[#B75D3B] px-[10px] py-[4px]">
            {num(recipe.kcal, " kcal")}
          </span>
          <span className="rounded-full bg-[#E9F6EC] text-[#2E6B3E] px-[10px] py-[4px]">
            {num(recipe.proteinG, "g")} protein
          </span>
          <span className="rounded-full bg-[#E7F3FC] text-[#2F6FA5] px-[10px] py-[4px]">
            {num(recipe.carbsG, "g")} carbs
          </span>
          <span className="rounded-full bg-[#F2F5F2] text-[#5B665F] px-[10px] py-[4px]">
            {num(recipe.fatG, "g")} fat
          </span>
          <span className="inline-flex items-center gap-[4px] rounded-full bg-[#F2F5F2] text-[#5B665F] px-[10px] py-[4px]">
            <Clock size={11} />
            {recipe.minutes} min
          </span>
        </div>
        {recipe.recipeId && (
          <p className="text-[12px] text-[#8E978F] mt-[8px]">
            Nutrition and amounts are per serving.
          </p>
        )}

        <h3 className="text-[15px] font-semibold mt-[22px] mb-[4px]">Ingredients</h3>
        {!detail ? (
          <p className="text-[13.5px] text-[#8E978F] py-[10px]">
            {failed ? "Couldn't load this recipe. Please try again." : "Loading recipe…"}
          </p>
        ) : (
          <ul>
            {detail.ingredients.map((i) => (
              <li
                key={i.id}
                className="flex items-center gap-[12px] py-[11px] border-b border-[#1d2a2214] last:border-b-0 text-[14px]"
              >
                <span
                  className={`w-[8px] h-[8px] rounded-full flex-none ${
                    i.have ? "bg-[#4E9E5C]" : "bg-[#F2A07E]"
                  }`}
                />
                <span className="flex-1 min-w-0">
                  {i.label}
                  {!i.have && <span className="text-[#B75D3B] text-[12px] ml-[6px]">(need)</span>}
                </span>
                <span className="font-mono text-[12.5px] text-[#5B665F] tabular-nums">
                  {i.grams} g
                </span>
              </li>
            ))}
          </ul>
        )}

        {detail && detail.steps.length > 0 && (
          <>
            <h3 className="text-[15px] font-semibold mt-[22px] mb-[10px]">Steps</h3>
            <ol className="grid gap-[10px] list-decimal pl-[22px] text-[14px] leading-[1.5] text-[#3b4740] marker:text-[#5B665F]">
              {detail.steps.map((s, idx) => (
                <li key={idx} className="pl-[4px]">
                  {s.lead && <b className="font-semibold text-[#1D2A22]">{s.lead}</b>} {s.text}
                </li>
              ))}
            </ol>
          </>
        )}

        <div className="flex flex-wrap items-center gap-[10px] mt-[24px]">
          <Link
            href={cookHref}
            className="inline-flex items-center gap-[7px] rounded-full bg-[#2E6B3E] text-white h-[46px] px-[22px] text-[14px] font-medium shadow-[0_14px_28px_-14px_rgba(46,107,62,.7)]"
          >
            <Play size={14} />
            Cook now
          </Link>
          <button
            type="button"
            onClick={() =>
              canPlan ? void plan.start() : setNote("Adding to today's plan is coming soon.")
            }
            disabled={plan.busy}
            className="rounded-full border border-[#1d2a2224] bg-transparent h-[46px] px-[22px] text-[14px] cursor-pointer hover:border-[#4E9E5C] disabled:opacity-60 disabled:cursor-wait"
          >
            Add to today&apos;s plan
          </button>
        </div>
        {note && (
          <p role="status" className="mt-[10px] text-[12.5px] text-[#8E978F]">
            {note}
          </p>
        )}
        <AddToPlanStatus state={plan} recipeName={recipe.name} />
      </div>
    </dialog>
  );
}
