// My Kitchen ka backend abhi production par deploy nahi hua.
// Jab tak ye flag "on" na ho, page purane local (browser) tareeqe se chalta hai
// aur proxy bhi /kitchen aur kitchen-transfer requests backend tak nahi bhejta.
//
// Staging / local backend par test karne ke liye .env.local mein:
//   NEXT_PUBLIC_KITCHEN_API=on
// Production mein ye tab hi lagana jab backend deploy + verify ho jaye
// (backend repo: docs/MY_KITCHEN_RELEASE_CHECKLIST.md).
// NEXT_PUBLIC_ value build ke waqt bundle mein jati hai: badalne ke baad dobara build karo.
export const KITCHEN_API_ENABLED = process.env.NEXT_PUBLIC_KITCHEN_API === "on";
