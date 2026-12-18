import { ROLE_PALETTES, STATUS_PALETTES, SURFACE_PALETTES, BRAND_PALETTE } from './tokens';

export const colors = {
  brand: BRAND_PALETTE,
  primary: ROLE_PALETTES.customer.light.accent,
  primaryDark: ROLE_PALETTES.customer.light.accentDeep,
  primarySoft: ROLE_PALETTES.customer.light.accentSoft,
  secondary: BRAND_PALETTE.antiqueBrass,
  accent: ROLE_PALETTES.customer.light.accent,
  accentSoft: ROLE_PALETTES.customer.light.accentSoft,

  background: SURFACE_PALETTES.light.background,
  surface: SURFACE_PALETTES.light.surface,
  surfaceHighlight: SURFACE_PALETTES.light.surfaceSecondary,

  text: SURFACE_PALETTES.light.textPrimary,
  textSecondary: SURFACE_PALETTES.light.textSecondary,
  textMuted: SURFACE_PALETTES.light.textMuted,
  textInverse: SURFACE_PALETTES.light.textInverse,

  border: SURFACE_PALETTES.light.borderDefault,
  borderStrong: SURFACE_PALETTES.light.borderStrong,

  error: STATUS_PALETTES.light.error,
  danger: STATUS_PALETTES.light.error,
  dangerSoft: STATUS_PALETTES.light.errorSoft,
  success: STATUS_PALETTES.light.success,
  warning: STATUS_PALETTES.light.warning,
  warningSoft: STATUS_PALETTES.light.warningSoft,
  info: STATUS_PALETTES.light.info,
};
