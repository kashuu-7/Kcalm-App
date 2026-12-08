"use client";

import { useState } from "react";
import Link from "next/link";
import { addRecipeToToday, checkTodaySlot } from "../dashboard/MealsContext";
import type { Meal } from "../../lib/kitchen/designer";

// "Add to my plan": recipe aaj ke plan mein usi meal (jo panel mein chuna tha) ki jagah lagti hai.
// Pehle confirm, phir backend swap (recipe_id ke saath). Sirf backend recipe ke liye.

type Phase =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "confirm"; slotType: string; current: string | null }
  | { kind: "saving"; slotType: string }
  | { kind: "done"; slotType: string }
  | { kind: "error"; message: string };

export function useAddToPlan(recipeId: string | null, meal: Meal) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  const start = async () => {
    if (!recipeId || phase.kind === "checking" || phase.kind === "saving") return;
    setPhase({ kind: "checking" });
    const r = await checkTodaySlot(recipeId, meal);
    setPhase(r.ok ? { kind: "confirm", slotType: r.slotType, current: r.current } : { kind: "error", message: r.message });
  };

  const confirm = async () => {
    if (!recipeId || phase.kind !== "confirm") return;
    const slotType = phase.slotType;
    setPhase({ kind: "saving", slotType });
    const err = await addRecipeToToday(recipeId, meal);
    setPhase(err ? { kind: "error", message: err } : { kind: "done", slotType });
  };

  const cancel = () => setPhase({ kind: "idle" });

  return { phase, start, confirm, cancel, busy: phase.kind === "checking" || phase.kind === "saving" };
}

export function AddToPlanStatus({
  state,
  recipeName,
  compact = false,
}: {
  state: ReturnType<typeof useAddToPlan>;
  recipeName: string;
  compact?: boolean;
}) {
  const { phase, confirm, cancel } = state;
  const text = compact ? "text-[12px]" : "text-[12.5px]";

  if (phase.kind === "idle") return null;
  if (phase.kind === "checking") {
    return (
      <p role="status" className={`mt-[8px] ${text} text-[#8E978F]`}>
        Checking today&apos;s plan…
      </p>
    );
  }
  if (phase.kind === "error") {
    return (
      <p role="status" className={`mt-[8px] ${text} text-[#B75D3B]`}>
        {phase.message}
      </p>
    );
  }
  if (phase.kind === "done") {
    return (
      <p role="status" className={`mt-[8px] ${text} text-[#2E6B3E]`}>
        Added to today&apos;s {phase.slotType.toLowerCase()} ·{" "}
        <Link href="/daily-plan" className="underline">
          View plan
        </Link>
      </p>
    );
  }

  const saving = phase.kind === "saving";
  const slot = phase.slotType.toLowerCase();
  const current = phase.kind === "confirm" ? phase.current : null;
  return (
    <div
      role="alertdialog"
      aria-label="Replace meal in today's plan"
      className={`mt-[10px] rounded-[14px] bg-[#F8FAF8] border border-[#1d2a2214] px-[12px] py-[10px] ${text} text-[#3b4740]`}
    >
      <p>
        {current ? (
          <>
            Replace today&apos;s {slot} (<b className="font-medium">{current}</b>) with{" "}
            <b className="font-medium">{recipeName}</b>?
          </>
        ) : (
          <>
            Add <b className="font-medium">{recipeName}</b> as today&apos;s {slot}?
          </>
        )}
      </p>
      <div className="flex items-center gap-[8px] mt-[8px]">
        <button
          type="button"
          onClick={() => void confirm()}
          disabled={saving}
          className="rounded-full bg-[#2E6B3E] text-white h-[32px] px-[14px] text-[12.5px] font-medium cursor-pointer disabled:opacity-60 disabled:cursor-wait"
        >
          {saving ? "Saving…" : current ? "Replace" : "Add"}
        </button>
        <button
          type="button"
          onClick={cancel}
          disabled={saving}
          className="rounded-full border border-[#1d2a2224] bg-[#ffffff] h-[32px] px-[14px] text-[12.5px] cursor-pointer hover:border-[#4E9E5C] disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
