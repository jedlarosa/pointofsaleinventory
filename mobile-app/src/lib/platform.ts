import { Capacitor } from "@capacitor/core";

export type RuntimePlatform = "web" | "electron" | "android" | "ios";

export function isElectron(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  return navigator.userAgent.includes("Electron");
}

export function isNativeMobile(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return Capacitor.isNativePlatform();
}

export function getPlatform(): RuntimePlatform {
  if (typeof window === "undefined") {
    return "web";
  }

  if (Capacitor.isNativePlatform()) {
    const platform = Capacitor.getPlatform();
    if (platform === "ios" || platform === "android") {
      return platform;
    }
  }

  if (isElectron()) {
    return "electron";
  }

  return "web";
}
