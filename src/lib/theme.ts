import { useSyncExternalStore } from "react";

// Light unless this browser has chosen dark. The choice is a `dark` class on <html>.
const KEY = "reflex-theme";

/** Runs in <head>, before anything is painted, so a dark page never flashes light. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="dark")document.documentElement.classList.add("dark")}catch{}`;

const listeners = new Set<() => void>();

function apply(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  listeners.forEach((notify) => notify());
}

function onStorage(e: StorageEvent) {
  if (e.key === KEY || e.key === null) apply(e.newValue === "dark");
}

function subscribe(notify: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function useTheme() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
  return {
    dark,
    setDark(next: boolean) {
      apply(next);
      try {
        localStorage.setItem(KEY, next ? "dark" : "light");
      } catch {
        // Storage is blocked: the choice lasts until the page is reloaded.
      }
    },
  };
}
