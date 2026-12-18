import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import {
  BRAND_PALETTE,
  MOBILE_THEME_STORAGE_KEY,
  ResolvedAppearance,
  ROLE_PALETTES,
  resolveMobileThemeRole,
  STATUS_PALETTES,
  SURFACE_PALETTES,
  ThemeAppearance,
  ThemeRole,
} from '../theme/tokens';
import { useAuthStore } from './authStore';

interface ThemeState {
  appearance: ThemeAppearance;
  isHydrated: boolean;
  setAppearance: (mode: ThemeAppearance) => Promise<void>;
  hydrateAppearance: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  appearance: 'system',
  isHydrated: false,

  setAppearance: async (mode: ThemeAppearance) => {
    set({ appearance: mode });
    try {
      await AsyncStorage.setItem(MOBILE_THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage failures cleanly
    }
  },

  hydrateAppearance: async () => {
    try {
      const saved = await AsyncStorage.getItem(MOBILE_THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        set({ appearance: saved, isHydrated: true });
        return;
      }
    } catch {
      // ignore storage errors cleanly
    }
    set({ isHydrated: true });
  },
}));

export function useAppTheme(roleOverride?: ThemeRole) {
  const { appearance, setAppearance, hydrateAppearance, isHydrated } = useThemeStore();
  const { user } = useAuthStore();
  const [systemScheme, setSystemScheme] = useState<ResolvedAppearance>(
    Appearance.getColorScheme() === 'dark' ? 'dark' : 'light',
  );

  useEffect(() => {
    if (!isHydrated) {
      hydrateAppearance();
    }
  }, [isHydrated, hydrateAppearance]);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, []);

  const resolvedAppearance: ResolvedAppearance =
    appearance === 'system' ? systemScheme : appearance;

  const role: ThemeRole =
    roleOverride ||
    resolveMobileThemeRole({
      role: user?.role,
      roles: user?.roles,
    });

  const surfaces = SURFACE_PALETTES[resolvedAppearance];
  const status = STATUS_PALETTES[resolvedAppearance];
  const roleAccent = ROLE_PALETTES[role][resolvedAppearance];

  return {
    appearance,
    resolvedAppearance,
    isDark: resolvedAppearance === 'dark',
    role,
    roleLabel: roleAccent.label,
    brand: BRAND_PALETTE,
    surfaces,
    status,
    roleAccent,
    setAppearance,
    colors: {
      primary: roleAccent.accent,
      primaryDark: roleAccent.accentDeep,
      primarySoft: roleAccent.accentSoft,
      primarySurface: roleAccent.accentSurface,
      secondary: roleAccent.accentStrong,
      accent: roleAccent.accent,
      accentSoft: roleAccent.accentSoft,
      onPrimary: roleAccent.onAccent,
      background: surfaces.background,
      surface: surfaces.surface,
      surfaceSecondary: surfaces.surfaceSecondary,
      surfaceHighlight: surfaces.surfaceSecondary,
      surfaceElevated: surfaces.surfaceElevated,
      text: surfaces.textPrimary,
      textSecondary: surfaces.textSecondary,
      textMuted: surfaces.textMuted,
      textInverse: surfaces.textInverse,
      border: surfaces.borderDefault,
      borderStrong: surfaces.borderStrong,
      divider: surfaces.divider,
      success: status.success,
      successSoft: status.successSoft,
      warning: status.warning,
      warningSoft: status.warningSoft,
      error: status.error,
      danger: status.error,
      dangerSoft: status.errorSoft,
      info: status.info,
      infoSoft: status.infoSoft,
      online: status.online,
      offline: status.offline,
      emergency: status.emergency,
    },
  };
}
