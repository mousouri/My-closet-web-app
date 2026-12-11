"use client";

import { useQuery } from "@tanstack/react-query";
import { DEFAULT_SETTINGS, toPublicSettings, type PublicSettings } from "@/lib/settings-shared";

const FALLBACK = toPublicSettings(DEFAULT_SETTINGS);

/** Storefront settings from the admin dashboard (falls back to defaults while loading). */
export function useStoreSettings(): PublicSettings {
  const { data } = useQuery({
    queryKey: ["store-settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings");
      if (!res.ok) throw new Error("Failed to load settings");
      return (await res.json()).settings as PublicSettings;
    },
    staleTime: 60_000,
  });
  return data ?? FALLBACK;
}
