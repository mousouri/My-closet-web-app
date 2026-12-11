"use client";

import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { useStoreSettings } from "@/hooks/use-store-settings";

/** Slim message bar above the site header, controlled from Admin → Settings. */
export function AnnouncementBar() {
  const pathname = usePathname();
  const { announcementEnabled, announcement } = useStoreSettings();
  if (!announcementEnabled || !announcement.trim() || pathname.startsWith("/admin")) return null;
  return (
    <div className="bg-primary px-4 py-2 text-center text-xs font-medium tracking-wide text-primary-foreground">
      <span className="inline-flex items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 opacity-80" />
        {announcement}
      </span>
    </div>
  );
}
