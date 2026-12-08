"use client";

import { useState, type FormEvent } from "react";
import { Bricolage_Grotesque } from "next/font/google";
import { Check, Copy, Plus, Trash2 } from "lucide-react";
import {
  ALL_GROUPS,
  addItem,
  buildListText,
  buyItem,
  itemAbbr,
  toggleItem,
  useGrocery,
  type AisleId,
  type GroupId,
} from "../smart-grocery/groceryStore";
import type { CategoryId } from "../../lib/kitchen/catalog";
import type { KitchenCategory } from "../../lib/api/kitchen";
import { KITCHEN_API_ENABLED } from "../../lib/kitchen/flag";
import { catalogCategoryForName, refreshKitchen } from "./kitchenRemoteStore";
import {
  findIngredientByName,
  hideShoppingItems,
  tickByName,
  useKitchen,
} from "./kitchenStore";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

// Grocery ke aisle <-> kitchen ki category
const AISLE_TO_CAT: Record<GroupId, CategoryId> = {
  vegetables: "vegetables",
  fruits: "fruits",
  protein: "protein",
  dairy: "dairy",
  grains: "grains",
  pantry: "oils",
  recipes: "vegetables",
};

const CAT_TO_AISLE: Record<CategoryId, AisleId> = {
  vegetables: "vegetables",
  fruits: "fruits",
  protein: "protein",
  dairy: "dairy",
  grains: "grains",
  legumes: "pantry",
  spices: "pantry",
  oils: "pantry",
};

// Backend kitchen category -> grocery aisle (naye item ke liye)
const KITCHEN_TO_AISLE: Record<KitchenCategory, AisleId> = {
  produce: "vegetables",
  meat_seafood: "protein",
  dairy: "dairy",
  grains: "grains",
  pantry: "pantry",
  frozen: "pantry",
  other: "pantry",
};

export default function ShoppingList() {
  const backend = KITCHEN_API_ENABLED;
  const { items, loading, error, buying, unknown } = useGrocery();
  const { cleared } = useKitchen();
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const visible = items.filter((i) => !cleared.has(i.id));
  const boughtCount = visible.filter((i) => i.checked).length;

  const onAdd = (e: FormEvent) => {
    e.preventDefault();
    const text = name.trim();
    if (!text) return;
    let aisle: AisleId = "pantry";
    if (backend) {
      const cat = catalogCategoryForName(text);
      if (cat) aisle = KITCHEN_TO_AISLE[cat];
    } else {
      const match = findIngredientByName(text);
      if (match) aisle = CAT_TO_AISLE[match.cat];
    }
    addItem({ name: text, qty: qty.trim() || "1", aisle });
    setName("");
    setQty("");
  };

  const onToggle = async (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    if (!backend) {
      toggleItem(id);
      // Ab tak bought nahi tha, ab bought hua: kitchen me bhi daal do
      if (!item.checked) tickByName(item.name, AISLE_TO_CAT[item.aisle]);
      return;
    }
    setNotice(null);
    if (item.checked) {
      // Untick: sirf list se (kitchen aur purchase history waisi hi rehti hai)
      toggleItem(id);
      return;
    }
    // Bought: kitchen-transfer (checked + kitchen ek saath), phir kitchen taaza
    const msg = await buyItem(id, () => void refreshKitchen());
    if (msg) setNotice(msg);
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildListText(visible));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard na mile to chup rahe */
    }
  };

  return (
    <section className="bg-[#ffffff] border border-[#1d2a2214] rounded-[24px] p-[22px] shadow-[var(--shadow)] min-w-0">
      <header className="flex items-center justify-between gap-[12px] flex-wrap mb-[16px]">
        <h2 className={`${bricolage.className} text-[20px] font-semibold tracking-[-.03em]`}>
          Shopping list
        </h2>
        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            onClick={onCopy}
            disabled={visible.length === 0}
            className="inline-flex items-center gap-[7px] rounded-full border border-[#1d2a2214] bg-[#ffffff] h-[38px] px-[14px] text-[13px] cursor-pointer hover:bg-[#f2f5f2] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={() => hideShoppingItems(visible.filter((i) => i.checked).map((i) => i.id))}
            disabled={boughtCount === 0}
            className="inline-flex items-center gap-[7px] rounded-full border border-[#1d2a2214] bg-[#ffffff] h-[38px] px-[14px] text-[13px] cursor-pointer hover:bg-[#f2f5f2] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2 size={14} />
            Clear bought
          </button>
        </div>
      </header>

      <form onSubmit={onAdd} className="flex items-center gap-[10px] mb-[14px]">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add an item, e.g. lemons"
          aria-label="Item name"
          maxLength={60}
          className="flex-1 min-w-0 h-[44px] rounded-full border border-[#1d2a2224] bg-transparent px-[18px] text-[14px] outline-none focus:border-[#4E9E5C]"
        />
        <input
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          placeholder="Qty"
          aria-label="Quantity"
          maxLength={20}
          className="w-[84px] h-[44px] rounded-full border border-[#1d2a2224] bg-transparent px-[16px] text-[14px] outline-none focus:border-[#4E9E5C]"
        />
        <button
          type="submit"
          disabled={!name.trim()}
          className="inline-flex items-center gap-[6px] rounded-full bg-[#2E6B3E] text-white h-[44px] px-[18px] text-[14px] font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={15} />
          Add
        </button>
      </form>

      {loading && items.length === 0 ? (
        <p className="text-[14px] text-[#8E978F] py-[18px]">Loading your list…</p>
      ) : error && items.length === 0 ? (
        <p className="text-[14px] text-[#B75D3B] py-[18px]">
          Couldn&apos;t load your shopping list. Please try again in a moment.
        </p>
      ) : visible.length === 0 ? (
        <p className="text-[14px] text-[#8E978F] py-[18px]">
          Your shopping list is empty. Add an item above.
        </p>
      ) : (
        <ul className="grid">
          {visible.map((item) => {
            const group = ALL_GROUPS.find((g) => g.id === item.aisle);
            const busy = buying.has(item.id) || unknown.has(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => void onToggle(item.id)}
                  disabled={busy}
                  aria-pressed={item.checked}
                  aria-busy={busy || undefined}
                  className={`w-full flex items-center gap-[14px] py-[10px] text-left cursor-pointer disabled:cursor-wait ${
                    busy ? "opacity-60" : ""
                  }`}
                >
                  <span
                    className="w-[38px] h-[38px] rounded-[12px] grid place-items-center text-[12.5px] font-medium text-[#3b4740] flex-none"
                    style={{ background: group?.color ?? "#F2F5F2" }}
                  >
                    {itemAbbr(item.name)}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span
                      className={`block text-[14.5px] font-medium truncate ${
                        item.checked ? "line-through text-[#8E978F]" : ""
                      }`}
                    >
                      {item.name}
                    </span>
                    <span className="block text-[12.5px] text-[#8E978F]">{item.qty}</span>
                  </span>
                  <span
                    className={`grid place-items-center w-[24px] h-[24px] rounded-full border flex-none transition-colors duration-200 ${
                      item.checked
                        ? "bg-[#4E9E5C] border-[#4E9E5C] text-white"
                        : "border-[#1d2a2230] text-transparent"
                    }`}
                  >
                    <Check size={13} strokeWidth={3} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {notice && (
        <p role="status" className="text-[12.5px] text-[#B75D3B] mt-[12px]">
          {notice}
        </p>
      )}

      <p className="text-[12px] text-[#8E978F] mt-[14px]">
        Ticking an item marks it bought and adds it to your kitchen.
      </p>
    </section>
  );
}
