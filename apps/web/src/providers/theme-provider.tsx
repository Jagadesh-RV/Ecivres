"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import {
  ResolvedAppearance,
  ROLE_PALETTES,
  resolveThemeRole,
  THEME_STORAGE_KEY,
  ThemeAppearance,
  ThemeRole,
} from "@/lib/theme-tokens";

interface ThemeContextValue {
  appearance: ThemeAppearance;
  resolvedAppearance: ResolvedAppearance;
  role: ThemeRole;
  roleLabel: string;
  setAppearance: (mode: ThemeAppearance) => void;
  cycleAppearance: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemPreference(): ResolvedAppearance {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readPersistedAppearance(): ThemeAppearance {
  if (typeof window === "undefined") return "system";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return "system";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuthStore();

  const [appearance, setAppearanceState] = useState<ThemeAppearance>("system");
  const [systemPref, setSystemPref] = useState<ResolvedAppearance>("light");

  // Hydrate user appearance preference independently of auth state
  useEffect(() => {
    setAppearanceState(readPersistedAppearance());
    setSystemPref(getSystemPreference());

    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e: MediaQueryListEvent) => {
      setSystemPref(e.matches ? "dark" : "light");
    };
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  const resolvedAppearance: ResolvedAppearance =
    appearance === "system" ? systemPref : appearance;

  const role: ThemeRole = useMemo(
    () =>
      resolveThemeRole({
        role: user?.role,
        roles: user?.roles,
        pathname,
      }),
    [user?.role, user?.roles, pathname],
  );

  // Apply resolved attributes synchronously when appearance or role changes
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.theme = resolvedAppearance;
    root.dataset.role = role;
    root.style.colorScheme = resolvedAppearance;
    root.classList.toggle("dark", resolvedAppearance === "dark");
  }, [resolvedAppearance, role]);

  const setAppearance = useCallback((mode: ThemeAppearance) => {
    setAppearanceState(mode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const cycleAppearance = useCallback(() => {
    setAppearance(
      appearance === "light" ? "dark" : appearance === "dark" ? "system" : "light",
    );
  }, [appearance, setAppearance]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      appearance,
      resolvedAppearance,
      role,
      roleLabel: ROLE_PALETTES[role][resolvedAppearance].label,
      setAppearance,
      cycleAppearance,
    }),
    [appearance, resolvedAppearance, role, setAppearance, cycleAppearance],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeEngine(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      appearance: "system",
      resolvedAppearance: "light",
      role: "brand",
      roleLabel: "Porcelain & Ink",
      setAppearance: () => {},
      cycleAppearance: () => {},
    };
  }
  return ctx;
}
