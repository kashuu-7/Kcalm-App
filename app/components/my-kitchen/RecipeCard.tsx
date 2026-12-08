"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";
import { CalendarPlus, Check, Clock, Pencil, Play } from "lucide-react";
import type { KitchenRecipeView } from "../../lib/kitchen/recipeView";
import type { Meal } from "../../lib/kitchen/designer";
import { KITCHEN_API_ENABLED } from "../../lib/kitchen/flag";
import RecipeModal from "./RecipeModal";
import { AddToPlanStatus, useAddToPlan } from "./AddToPlan";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

const num = (n: number | null, unit: string) => (n === null ? "—" : `${n}${unit}`);

export default function RecipeCard({ recipe, meal }: { recipe: KitchenRecipeView; meal: Meal }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // Sirf backend recipe plan mein ja sakti hai (local designer ki recipe database mein nahi)
  const canPlan = KITCHEN_API_ENABLED && !!recipe.recipeId;
  const plan = useAddToPlan(canPlan ? recipe.recipeId : null, meal);
  const close = useCallback(() => setOpen(false), []);
  const missing = recipe.missing;
  const cookHref = recipe.recipeId
    ? `/recipe-player?recipe=${encodeURIComponent(recipe.recipeId)}`
    : "/recipe-player";

  return (
    <article className="bg-[#ffffff] border border-[#1d2a2214] rounded-[24px] p-[16px] shadow-[var(--shadow)] min-w-0 flex flex-col">
      {/* Tasveer ki jagah rang-birangi art */}
      <div
        className="relative h-[130px] rounded-[16px] overflow-hidden"
        style={{
          background: `linear-gradient(110deg, ${recipe.art[0]} 0%, ${recipe.art[1]} 100%)`,
        }}
      >
        {recipe.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={recipe.imageUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <>
            <span
              className="absolute top-[10px] left-[44%] w-[108px] h-[108px] rounded-full"
              style={{ background: "#F3DDBB" }}
            />
            <span
              className="absolute top-[14px] right-[10%] w-[100px] h-[100px] rounded-full"
              style={{ background: recipe.art[2] }}
            />
          </>
        )}
        <span className="absolute top-[10px] left-[10px] inline-flex items-center gap-[6px] rounded-full bg-[#ffffffe6] px-[11px] py-[5px] text-[12px] text-[#3b4740]">
          <Pencil size={12} />
          {recipe.badge}
        </span>
      </div>

      <h3 className={`${bricolage.className} text-[19px] font-semibold tracking-[-.03em] leading-[1.15] mt-[14px]`}>
        {recipe.name}
      </h3>
      <p className="text-[13px] text-[#8E978F] mt-[6px] min-h-[38px]">{recipe.blurb}</p>

      <div className="flex flex-wrap gap-[6px] mt-[12px] font-mono text-[11.5px]">
        <span className="rounded-full bg-[#FFEFE7] text-[#B75D3B] px-[9px] py-[3px]">
          {num(recipe.kcal, " kcal")}
        </span>
        <span className="rounded-full bg-[#E9F6EC] text-[#2E6B3E] px-[9px] py-[3px]">
          {num(recipe.proteinG, "g")} P
        </span>
        <span className="rounded-full bg-[#E7F3FC] text-[#2F6FA5] px-[9px] py-[3px]">
          {num(recipe.carbsG, "g")} C
        </span>
        <span className="inline-flex items-center gap-[4px] rounded-full bg-[#F2F5F2] text-[#5B665F] px-[9px] py-[3px]">
          <Clock size={11} />
          {recipe.minutes} min
        </span>
      </div>

      {!recipe.nutritionComplete && (
        <p className="mt-[8px] text-[12px] text-[#8E978F]">Some nutrition values are unavailable.</p>
      )}

      <div className="mt-[14px]">
        <div className="flex justify-between text-[12.5px] text-[#3b4740]">
          <span>
            Uses {recipe.used} of your items
            {recipe.total > recipe.used ? ` (${recipe.total} needed)` : ""}
          </span>
          <b className="font-medium tabular-nums">{recipe.percent}%</b>
        </div>
        <div className="h-[5px] rounded-full bg-[#F2F5F2] overflow-hidden mt-[6px]">
          <i
            className="block h-full rounded-full bg-[#4E9E5C]"
            style={{ width: `${recipe.percent}%` }}
          />
        </div>
      </div>

      {missing.length === 0 ? (
        <span className="mt-[12px] inline-flex w-fit items-center gap-[6px] rounded-full bg-[#EEF8F0] text-[#2E6B3E] px-[11px] py-[6px] text-[12.5px]">
          <Check size={13} />
          Everything is in your kitchen
        </span>
      ) : (
        <span className="mt-[12px] inline-flex w-fit max-w-full items-center rounded-full bg-[#FFEFE7] text-[#B75D3B] px-[11px] py-[6px] text-[12.5px]">
          You need: {missing.map((m) => m.label).join(", ")}
        </span>
      )}

      <div className="mt-auto pt-[14px] flex items-center gap-[8px]">
        <Link
          href={cookHref}
          className="inline-flex items-center gap-[6px] rounded-full bg-[#2E6B3E] text-white h-[38px] px-[16px] text-[13px] font-medium"
        >
          <Play size={13} />
          Cook now
        </Link>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="rounded-full border border-[#1d2a2224] bg-[#ffffff] h-[38px] px-[16px] text-[13px] cursor-pointer hover:border-[#4E9E5C]"
        >
          Recipe
        </button>
        <button
          type="button"
          aria-label="Add to my plan"
          title="Add to my plan"
          onClick={() =>
            canPlan ? void plan.start() : setNote("Adding to your plan is coming soon.")
          }
          disabled={plan.busy}
          className="rounded-full border border-[#1d2a2224] bg-[#ffffff] w-[38px] h-[38px] grid place-items-center cursor-pointer hover:border-[#4E9E5C] disabled:opacity-60 disabled:cursor-wait"
        >
          <CalendarPlus size={15} />
        </button>
      </div>

      {note && (
        <p role="status" className="mt-[8px] text-[12px] text-[#8E978F]">
          {note}
        </p>
      )}
      <AddToPlanStatus state={plan} recipeName={recipe.name} compact />

      {open && <RecipeModal recipe={recipe} meal={meal} onClose={close} />}
    </article>
  );
}
