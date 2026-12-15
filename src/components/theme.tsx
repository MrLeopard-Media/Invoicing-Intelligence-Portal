"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

const themeEvent = "interlink-theme";
function applyTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  window.dispatchEvent(new Event(themeEvent));
}
function subscribe(change: () => void) {
  const sync = (e: StorageEvent) => {
    if (e.key === themeEvent) applyTheme(e.newValue === "dark");
  };
  window.addEventListener(themeEvent, change);
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener(themeEvent, change);
    window.removeEventListener("storage", sync);
  };
}

export function ThemeSwitch() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );
  function choose(next: boolean) {
    applyTheme(next);
    try {
      localStorage.setItem(themeEvent, next ? "dark" : "light");
    } catch {
      /* Storage may be disabled. */
    }
  }
  return (
    <div className="theme-switch" role="group" aria-label="Appearance">
      <button
        type="button"
        aria-pressed={!dark}
        aria-label="Light mode"
        title="Light mode"
        onClick={() => choose(false)}
      >
        <Sun />
      </button>
      <button
        type="button"
        aria-pressed={dark}
        aria-label="Dark mode"
        title="Dark mode"
        onClick={() => choose(true)}
      >
        <Moon />
      </button>
    </div>
  );
}
