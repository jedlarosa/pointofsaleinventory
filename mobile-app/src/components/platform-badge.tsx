"use client";

import { useSyncExternalStore } from "react";
import { getPlatform, type RuntimePlatform } from "@/lib/platform";

const PLATFORM_LABELS: Record<RuntimePlatform, string> = {
  web: "Web",
  electron: "Desktop (Electron)",
  android: "Mobile (Android)",
  ios: "Mobile (iOS)",
};

const subscribe = () => () => {};

export function PlatformBadge() {
  const platform = useSyncExternalStore<RuntimePlatform>(
    subscribe,
    getPlatform,
    () => "web"
  );

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-black/[.08] bg-black/[.03] px-3 py-1 text-xs font-medium text-zinc-700 dark:border-white/[.145] dark:bg-white/[.06] dark:text-zinc-300">
      <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
      Running on {PLATFORM_LABELS[platform]}
    </span>
  );
}
