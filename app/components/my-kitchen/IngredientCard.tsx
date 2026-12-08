"use client";

import { Bricolage_Grotesque } from "next/font/google";
import { Check, type LucideIcon } from "lucide-react";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

export type ChipView = {
  id: string;
  label: string;
  blocked: boolean; // diet/allergy ki wajah se band (sirf local mode)
  hint?: string; // hover par chhota sa note
};

type Props = {
  icon: LucideIcon;
  label: string;
  items: ChipView[]; // is group ki saari cheezein
  shown: ChipView[]; // search ke baad jo dikhani hain
  ticked: Set<string>;
  pending?: Set<string>; // save ho rahi hain
  locked?: boolean; // data pakka nahi (backend se refresh fail): tap band
  onToggle: (id: string) => void;
  onMany: (ids: string[], on: boolean) => void;
};

export default function IngredientCard({
  icon: Icon,
  label,
  items,
  shown,
  ticked,
  pending,
  locked = false,
  onToggle,
  onMany,
}: Props) {
  const usable = items.filter((i) => !i.blocked);
  const inStock = usable.filter((i) => ticked.has(i.id)).length;
  const usableIds = usable.map((i) => i.id);

  return (
    <article className="bg-[#ffffff] border border-[#1d2a2214] rounded-[24px] p-[20px] shadow-[var(--shadow)] min-w-0">
      <header className="flex items-center gap-[12px] mb-[14px]">
        <span className="bg-[#e9f6ec] text-[#1d2a22a6] w-[40px] h-[40px] rounded-[13px] grid place-items-center flex-none">
          <Icon size={16} />
        </span>
        <div className="flex-1 min-w-0">
          <h3 className={`${bricolage.className} text-[16px] font-semibold tracking-[-.02em] leading-[1.1]`}>
            {label}
          </h3>
          <p className="text-[12px] text-[#8E978F] mt-[2px]">
            {inStock} of {items.length} in stock
          </p>
        </div>
        <div className="flex items-center gap-[6px] text-[12.5px] text-[#5B665F]">
          <button
            type="button"
            disabled={locked}
            onClick={() => onMany(usableIds, true)}
            aria-label={`Select all ${label}`}
            className="cursor-pointer hover:text-[#1D2A22] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            All
          </button>
          <span aria-hidden>·</span>
          <button
            type="button"
            disabled={locked}
            onClick={() => onMany(usableIds, false)}
            aria-label={`Select none in ${label}`}
            className="cursor-pointer hover:text-[#1D2A22] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            None
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-[8px]">
        {shown.map((item) => {
          const off = item.blocked;
          const on = ticked.has(item.id);
          const busy = pending?.has(item.id) ?? false;
          const style = off
            ? "border-[#1d2a2214] bg-[#F8FAF8] text-[#B4BCB6] cursor-not-allowed"
            : on
              ? "border-[#4E9E5C] bg-[#EEF8F0] text-[#1D2A22] cursor-pointer"
              : "border-[#1d2a2224] bg-[#ffffff] text-[#3b4740] cursor-pointer hover:border-[#4E9E5C]";
          return (
            <button
              key={item.id}
              type="button"
              disabled={off || busy || locked}
              aria-pressed={on && !off}
              aria-busy={busy || undefined}
              title={off ? "Not allowed on your diet" : item.hint}
              onClick={() => onToggle(item.id)}
              className={`inline-flex items-center gap-[7px] rounded-full border pl-[7px] pr-[13px] h-[34px] text-[13px] transition-[color,background-color,border-color,opacity] duration-200 disabled:cursor-not-allowed ${
                busy ? "opacity-60" : ""
              } ${style}`}
            >
              <span
                className={`grid place-items-center w-[18px] h-[18px] rounded-full border flex-none ${
                  on
                    ? `border-[#4E9E5C] bg-[#4E9E5C] text-white ${off ? "opacity-40" : ""}`
                    : "border-[#1d2a2230] text-transparent"
                }`}
              >
                <Check size={11} strokeWidth={3} />
              </span>
              <span className={off ? "line-through" : ""}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </article>
  );
}
