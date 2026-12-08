"use client";

import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";
import { ChefHat, Sparkles } from "lucide-react";
import {
  MEALS,
  TIME_OPTIONS,
  type DesignMode,
  type Meal,
} from "../../lib/kitchen/designer";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-[12px] text-[#8E978F] mb-[6px]">{label}</p>
      <div
        role="radiogroup"
        aria-label={label}
        className="flex flex-wrap gap-[2px] rounded-full bg-[#F2F5F2] p-[3px]"
      >
        {options.map((o) => {
          const active = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.id)}
              className={`flex-1 py-[7px] px-[8px] rounded-full whitespace-nowrap text-[12.5px] cursor-pointer transition-all duration-200 ${
                active
                  ? "bg-[#ffffff] text-[#1D2A22] shadow-[0_2px_8px_-3px_rgba(29,42,34,.25)]"
                  : "text-[#5B665F] hover:text-[#1D2A22]"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type Props = {
  meal: Meal;
  onMeal: (m: Meal) => void;
  time: string;
  onTime: (t: string) => void;
  mode: DesignMode;
  onMode: (m: DesignMode) => void;
  aimKcal: number;
  aimProtein: number;
  dayProtein: number;
  backend: boolean; // true = backend preview (per-meal target nahi deta)
  following: string[];
  tickedCount: number;
  dayKcal: number;
  designing: boolean;
  message: string | null;
  onDesign: () => void;
};

export default function CookPanel({
  meal,
  onMeal,
  time,
  onTime,
  mode,
  onMode,
  aimKcal,
  aimProtein,
  dayProtein,
  backend,
  following,
  tickedCount,
  dayKcal,
  designing,
  message,
  onDesign,
}: Props) {
  return (
    <aside className="bg-[#ffffff] border border-[#1d2a2214] rounded-[24px] p-[20px] shadow-[var(--shadow)] grid gap-[16px] lg:sticky lg:top-[16px]">
      <header className="flex items-center gap-[12px]">
        <span className="bg-[#E9F6EC] text-[#2E6B3E] w-[40px] h-[40px] rounded-[13px] grid place-items-center flex-none">
          <ChefHat size={18} />
        </span>
        <div className="min-w-0">
          <h3 className={`${bricolage.className} text-[16px] font-semibold tracking-[-.02em] leading-[1.1]`}>
            Cook from my kitchen
          </h3>
          <p className="text-[12px] text-[#8E978F] mt-[2px]">
            {backend ? "Recipes matched to what you ticked" : "Recipes built from what you ticked"}
          </p>
        </div>
      </header>

      <Segmented
        label="Meal"
        options={MEALS}
        value={meal}
        onChange={onMeal}
      />
      <Segmented
        label="Time"
        options={TIME_OPTIONS.map((t) => ({ id: t.id, label: t.label }))}
        value={time}
        onChange={onTime}
      />
      <Segmented
        label="Ingredients"
        options={[
          { id: "only" as DesignMode, label: "Only what I have" },
          { id: "extras" as DesignMode, label: "Up to 2 extras" },
        ]}
        value={mode}
        onChange={onMode}
      />

      {backend ? (
        // Backend per-meal target nahi deta aur recipes calories se rank nahi hoti:
        // is liye sirf din ka target dikhate hain (handoff doc)
        <div className="rounded-[14px] bg-[#F8FAF8] px-[14px] py-[11px] text-[13px] text-[#3b4740]">
          Your day: <b className="font-medium">{dayKcal.toLocaleString("en-US")} kcal</b> ·{" "}
          <b className="font-medium">{dayProtein} g protein</b>
        </div>
      ) : (
        <div className="rounded-[14px] bg-[#F8FAF8] px-[14px] py-[11px] text-[13px] text-[#3b4740]">
          Aim for <b className="font-medium">~{aimKcal} kcal</b> ·{" "}
          <b className="font-medium">{aimProtein} g protein</b>
        </div>
      )}

      <p className="text-[12px] text-[#8E978F] -mt-[6px]">
        {following.length > 0
          ? `Following: ${following.join(" · ")} · `
          : "No dietary filters · "}
        <Link href="/profile" className="text-[#2E6B3E] underline">
          change
        </Link>
      </p>

      <button
        type="button"
        onClick={onDesign}
        disabled={designing}
        className="rounded-full bg-[#2E6B3E] text-white h-[48px] inline-flex items-center justify-center gap-[8px] font-medium text-[14px] cursor-pointer shadow-[0_14px_28px_-14px_rgba(46,107,62,.7)] transition-[transform,opacity] duration-[250ms] ease-[var(--ease)] hover:-translate-y-[1px] disabled:opacity-70 disabled:cursor-wait"
      >
        <Sparkles size={16} className={designing ? "animate-pulse" : ""} />
        {designing ? "Designing…" : "Design recipes"}
      </button>

      {message && (
        <p role="status" className="text-[12.5px] text-[#B75D3B] -mt-[6px]">
          {message}
        </p>
      )}

      <p className="text-[12px] text-[#8E978F] -mt-[4px]">
        {backend
          ? `${tickedCount} ingredient${tickedCount === 1 ? "" : "s"} ticked. Matching checks which ingredients you have, not how much.`
          : `${tickedCount} ingredient${tickedCount === 1 ? "" : "s"} ticked. Portions are sized to your ${dayKcal.toLocaleString("en-US")} kcal day.`}
      </p>
    </aside>
  );
}
