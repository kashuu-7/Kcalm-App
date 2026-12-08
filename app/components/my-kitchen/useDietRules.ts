"use client";

import { useEffect, useState } from "react";
import { fetchDietPrefs } from "../../lib/api/profile";

// Profile ki diet aur allergies (backend se). Na mile to koi pabandi nahi.
export function useDietRules() {
  const [prefs, setPrefs] = useState<{ diet: string[]; allergens: string[] }>({
    diet: [],
    allergens: [],
  });

  useEffect(() => {
    let cancelled = false;
    fetchDietPrefs()
      .then((p) => {
        if (!cancelled && p) setPrefs(p);
      })
      .catch(() => {
        /* profile na mile to bina pabandi ke chalta rahe */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return prefs;
}
