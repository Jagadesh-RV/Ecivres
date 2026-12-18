export type ThemeAppearance = 'light' | 'dark' | 'system';
export type ResolvedAppearance = 'light' | 'dark';

export type ThemeRole =
  | 'brand'
  | 'customer'
  | 'provider'
  | 'admin'
  | 'super_admin'
  | 'operations'
  | 'enterprise';

export interface RoleAccentPalette {
  label: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  accentSurface: string;
  accentDeep: string;
  onAccent: string;
}

export const THEME_STORAGE_KEY = 'ecivres:appearance';

export const BRAND_PALETTE = {
  ink: '#252B2C',
  antiqueBrass: '#A1845C',
  porcelain: '#EAE4D9',
  stone: '#777E7B',
} as const;

export const SURFACE_PALETTES = {
  light: {
    background: '#F8F7F4',
    surface: '#FFFFFF',
    surfaceSecondary: '#EEECE6',
    surfaceElevated: '#FFFFFF',
    textPrimary: '#252B2C',
    textSecondary: '#4E5554',
    textMuted: '#777E7B',
    borderDefault: '#E2DDD3',
    borderStrong: '#C8C1B4',
    divider: '#EAE4D9',
  },
  dark: {
    background: '#141819',
    surface: '#1C2223',
    surfaceSecondary: '#252D2E',
    surfaceElevated: '#222A2B',
    textPrimary: '#F1F0EA',
    textSecondary: '#C7C9C4',
    textMuted: '#949B98',
    borderDefault: '#2B3435',
    borderStrong: '#3F4A4C',
    divider: '#252D2E',
  },
} as const;

export const STATUS_PALETTES = {
  light: {
    success: '#21845B',
    warning: '#A96F22',
    error: '#C24F4F',
    info: '#477BA9',
    online: '#26865C',
    offline: '#858C8C',
    emergency: '#A93232',
  },
  dark: {
    success: '#65C394',
    warning: '#E8B66D',
    error: '#EF8585',
    info: '#83B4DF',
    online: '#65C394',
    offline: '#9AA3A2',
    emergency: '#F07878',
  },
} as const;

export const ROLE_PALETTES: Record<ThemeRole, Record<ResolvedAppearance, RoleAccentPalette>> = {
  brand: {
    light: {
      label: 'Porcelain & Ink',
      accent: '#252B2C',
      accentStrong: '#A1845C',
      accentSoft: '#EAE4D9',
      accentSurface: '#F3EFE7',
      accentDeep: '#181C1D',
      onAccent: '#F8F7F4',
    },
    dark: {
      label: 'Porcelain & Ink',
      accent: '#C7A77B',
      accentStrong: '#D8BE95',
      accentSoft: '#2B261E',
      accentSurface: '#211E19',
      accentDeep: '#EAE4D9',
      onAccent: '#141819',
    },
  },
  customer: {
    light: {
      label: 'Mineral Teal',
      accent: '#527C7A',
      accentStrong: '#719995',
      accentSoft: '#DCEAE7',
      accentSurface: '#EAF2F0',
      accentDeep: '#263D3C',
      onAccent: '#FFFFFF',
    },
    dark: {
      label: 'Mineral Teal',
      accent: '#8FBAB4',
      accentStrong: '#A8CCC7',
      accentSoft: '#1F3433',
      accentSurface: '#182727',
      accentDeep: '#DCEAE7',
      onAccent: '#141819',
    },
  },
  provider: {
    light: {
      label: 'Sage & Moss',
      accent: '#647D63',
      accentStrong: '#849B7B',
      accentSoft: '#E0E9DC',
      accentSurface: '#EDF2E9',
      accentDeep: '#354735',
      onAccent: '#FFFFFF',
    },
    dark: {
      label: 'Sage & Moss',
      accent: '#A2BD98',
      accentStrong: '#B7CEA9',
      accentSoft: '#233123',
      accentSurface: '#1B251B',
      accentDeep: '#E0E9DC',
      onAccent: '#141819',
    },
  },
  admin: {
    light: {
      label: 'Slate Indigo',
      accent: '#606B8C',
      accentStrong: '#828DAE',
      accentSoft: '#E1E5F0',
      accentSurface: '#EEF0F6',
      accentDeep: '#343D58',
      onAccent: '#FFFFFF',
    },
    dark: {
      label: 'Slate Indigo',
      accent: '#A4AED2',
      accentStrong: '#BAC3E1',
      accentSoft: '#23283A',
      accentSurface: '#1B1F2C',
      accentDeep: '#E1E5F0',
      onAccent: '#141819',
    },
  },
  super_admin: {
    light: {
      label: 'Muted Bronze',
      accent: '#96764D',
      accentStrong: '#B39770',
      accentSoft: '#EEE5D7',
      accentSurface: '#F4EEE5',
      accentDeep: '#4B3C2B',
      onAccent: '#FFFFFF',
    },
    dark: {
      label: 'Muted Bronze',
      accent: '#C7A77B',
      accentStrong: '#D8BC95',
      accentSoft: '#342A1E',
      accentSurface: '#251F17',
      accentDeep: '#EEE5D7',
      onAccent: '#141819',
    },
  },
  operations: {
    light: {
      label: 'Dusty Plum',
      accent: '#806A7B',
      accentStrong: '#A18A9C',
      accentSoft: '#EAE1E8',
      accentSurface: '#F2EDF1',
      accentDeep: '#493B48',
      onAccent: '#FFFFFF',
    },
    dark: {
      label: 'Dusty Plum',
      accent: '#C2A9BB',
      accentStrong: '#D4BFD0',
      accentSoft: '#31252F',
      accentSurface: '#241C23',
      accentDeep: '#EAE1E8',
      onAccent: '#141819',
    },
  },
  enterprise: {
    light: {
      label: 'Porcelain Brass',
      accent: '#A1845C',
      accentStrong: '#B69B75',
      accentSoft: '#EDE6D8',
      accentSurface: '#F5F1E8',
      accentDeep: '#4E3E29',
      onAccent: '#FFFFFF',
    },
    dark: {
      label: 'Porcelain Brass',
      accent: '#C7A97E',
      accentStrong: '#D9BE96',
      accentSoft: '#342C20',
      accentSurface: '#252018',
      accentDeep: '#EDE6D8',
      onAccent: '#141819',
    },
  },
};

export function resolveThemeRole(options: {
  role?: string | null;
  roles?: string[] | null;
  pathname?: string | null;
}): ThemeRole {
  const path = (options.pathname || '').toLowerCase();
  const normalizedRoles = new Set<string>([
    ...(options.roles || []).map((r) => String(r).toUpperCase()),
    ...(options.role ? [String(options.role).toUpperCase()] : []),
  ]);

  if (path.startsWith('/provider') || path.startsWith('/login/provider')) return 'provider';
  if (path.startsWith('/customer') || path.startsWith('/login/customer')) return 'customer';
  if (path.startsWith('/admin/disputes') || path.startsWith('/admin/dispatch') || path.startsWith('/admin/reviews')) {
    return 'operations';
  }
  if (path.startsWith('/admin/audit') || path.startsWith('/admin/settings')) {
    if (normalizedRoles.has('SUPER_ADMIN')) return 'super_admin';
    return 'admin';
  }
  if (path.startsWith('/admin') || path.startsWith('/login/admin')) {
    if (normalizedRoles.has('SUPER_ADMIN')) return 'super_admin';
    if (
      normalizedRoles.has('SUPPORT_LEAD') ||
      normalizedRoles.has('MARKETPLACE_MANAGER') ||
      normalizedRoles.has('MODERATOR')
    ) {
      return 'operations';
    }
    return 'admin';
  }

  if (normalizedRoles.has('SUPER_ADMIN')) return 'super_admin';
  if (
    normalizedRoles.has('SUPPORT_LEAD') ||
    normalizedRoles.has('MARKETPLACE_MANAGER') ||
    normalizedRoles.has('DEPARTMENT_MANAGER') ||
    normalizedRoles.has('MODERATOR')
  ) {
    return 'operations';
  }
  if (
    normalizedRoles.has('FINANCE_ADMIN') ||
    normalizedRoles.has('OWNER') ||
    normalizedRoles.has('BILLING') ||
    normalizedRoles.has('MANAGER') ||
    normalizedRoles.has('EMPLOYEE')
  ) {
    return 'enterprise';
  }
  if (normalizedRoles.has('ADMIN') || normalizedRoles.has('PLATFORM_ADMIN')) return 'admin';
  if (normalizedRoles.has('PROVIDER')) return 'provider';
  if (normalizedRoles.has('CUSTOMER')) return 'customer';

  return 'brand';
}
