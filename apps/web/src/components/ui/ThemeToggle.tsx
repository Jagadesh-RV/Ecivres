"use client";

import React, { useEffect, useState } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { useThemeEngine } from "@/providers/theme-provider";
import { ThemeAppearance } from "@/lib/theme-tokens";

interface ThemeToggleProps {
  variant?: "compact" | "segmented";
}

const MODES: Array<{ id: ThemeAppearance; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export function ThemeToggle({ variant = "compact" }: ThemeToggleProps) {
  const { appearance, resolvedAppearance, roleLabel, setAppearance, cycleAppearance } =
    useThemeEngine();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (variant === "segmented") {
    return (
      <div className="rounded-2xl bg-card border border-border p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-foreground">Appearance & Theme</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Active Accent: <span className="font-semibold text-role-accent">{roleLabel}</span> ·{" "}
              Porcelain &amp; Ink System
            </p>
          </div>
          {mounted && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-role-soft text-role-deep border border-border">
              {resolvedAppearance === "dark" ? "Dark Canvas" : "Light Canvas"}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mounted && appearance === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setAppearance(m.id)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? "bg-role-accent text-role-on-accent border-role-accent shadow-xs"
                    : "bg-secondary text-foreground border-border hover:border-border-strong"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const ActiveIcon =
    !mounted || appearance === "system"
      ? Monitor
      : resolvedAppearance === "dark"
        ? Moon
        : Sun;

  const label = !mounted
    ? "Theme"
    : appearance === "system"
      ? "Auto"
      : appearance === "dark"
        ? "Dark"
        : "Light";

  return (
    <button
      type="button"
      onClick={cycleAppearance}
      title="Switch theme (Light / Dark / System)"
      aria-label="Switch theme appearance"
      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-border bg-surface text-xs font-semibold text-foreground hover:border-role-accent transition-colors cursor-pointer"
    >
      <ActiveIcon className="h-3.5 w-3.5 text-role-accent" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
