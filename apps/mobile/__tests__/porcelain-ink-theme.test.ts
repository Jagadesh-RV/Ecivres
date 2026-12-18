import {
  BRAND_PALETTE,
  ROLE_PALETTES,
  STATUS_PALETTES,
  SURFACE_PALETTES,
  resolveMobileThemeRole,
} from '../src/theme/tokens';
import { useThemeStore } from '../src/stores/themeStore';
import { isPrivilegedUser, extractUserRoles, useAuthStore } from '../src/stores/authStore';

describe('Porcelain & Ink Design System (Mobile & Shared Contract)', () => {
  it('enforces exact Porcelain & Ink brand palette', () => {
    expect(BRAND_PALETTE.ink).toBe('#252B2C');
    expect(BRAND_PALETTE.antiqueBrass).toBe('#A1845C');
    expect(BRAND_PALETTE.porcelain).toBe('#EAE4D9');
    expect(BRAND_PALETTE.stone).toBe('#777E7B');
  });

  it('defines light and dark canvas surfaces cleanly', () => {
    expect(SURFACE_PALETTES.light.background).toBe('#F8F7F4');
    expect(SURFACE_PALETTES.light.surface).toBe('#FFFFFF');
    expect(SURFACE_PALETTES.light.surfaceSecondary).toBe('#EEECE6');
    expect(SURFACE_PALETTES.light.textPrimary).toBe('#252B2C');

    expect(SURFACE_PALETTES.dark.background).toBe('#141819');
    expect(SURFACE_PALETTES.dark.surface).toBe('#1C2223');
    expect(SURFACE_PALETTES.dark.surfaceSecondary).toBe('#252D2E');
    expect(SURFACE_PALETTES.dark.textPrimary).toBe('#F1F0EA');
  });

  it('defines distinct role accents across all actual marketplace roles', () => {
    expect(ROLE_PALETTES.customer.light.accent).toBe('#527C7A');
    expect(ROLE_PALETTES.customer.dark.accent).toBe('#8FBAB4');

    expect(ROLE_PALETTES.provider.light.accent).toBe('#647D63');
    expect(ROLE_PALETTES.provider.dark.accent).toBe('#A2BD98');

    expect(ROLE_PALETTES.admin.light.accent).toBe('#606B8C');
    expect(ROLE_PALETTES.admin.dark.accent).toBe('#A4AED2');

    expect(ROLE_PALETTES.super_admin.light.accent).toBe('#96764D');
    expect(ROLE_PALETTES.super_admin.dark.accent).toBe('#C7A77B');

    expect(ROLE_PALETTES.operations.light.accent).toBe('#806A7B');
    expect(ROLE_PALETTES.operations.dark.accent).toBe('#C2A9BB');
  });

  it('maintains consistent semantic status tokens separated from role accents', () => {
    expect(STATUS_PALETTES.light.success).toBe('#21845B');
    expect(STATUS_PALETTES.light.warning).toBe('#A96F22');
    expect(STATUS_PALETTES.light.error).toBe('#C24F4F');
    expect(STATUS_PALETTES.light.info).toBe('#477BA9');
    expect(STATUS_PALETTES.light.online).toBe('#26865C');
    expect(STATUS_PALETTES.light.offline).toBe('#858C8C');
    expect(STATUS_PALETTES.light.emergency).toBe('#A93232');

    expect(STATUS_PALETTES.dark.success).toBe('#65C394');
    expect(STATUS_PALETTES.dark.warning).toBe('#E8B66D');
    expect(STATUS_PALETTES.dark.error).toBe('#EF8585');
    expect(STATUS_PALETTES.dark.info).toBe('#83B4DF');
    expect(STATUS_PALETTES.dark.emergency).toBe('#F07878');
  });

  it('resolves all backend roles to their designated theme role without altering auth logic', () => {
    expect(resolveMobileThemeRole({ role: 'CUSTOMER' })).toBe('customer');
    expect(resolveMobileThemeRole({ role: 'PROVIDER' })).toBe('provider');
    expect(resolveMobileThemeRole({ role: 'ADMIN' })).toBe('admin');
    expect(resolveMobileThemeRole({ role: 'SUPER_ADMIN' })).toBe('super_admin');
    expect(resolveMobileThemeRole({ role: 'SUPPORT_LEAD' })).toBe('operations');
    expect(resolveMobileThemeRole({ role: 'FINANCE_ADMIN' })).toBe('enterprise');
    expect(resolveMobileThemeRole({ role: null })).toBe('brand');
  });

  it('persists explicit appearance selection independently of auth state', async () => {
    await useThemeStore.getState().setAppearance('dark');
    expect(useThemeStore.getState().appearance).toBe('dark');
    await useThemeStore.getState().setAppearance('light');
    expect(useThemeStore.getState().appearance).toBe('light');
    await useThemeStore.getState().setAppearance('system');
    expect(useThemeStore.getState().appearance).toBe('system');
  });

  it('recognizes privileged/admin roles across mobile multi-portal routing', async () => {
    expect(isPrivilegedUser({ role: 'ADMIN' })).toBe(true);
    expect(isPrivilegedUser({ roles: ['SUPER_ADMIN'] })).toBe(true);
    expect(isPrivilegedUser({ roles: ['SUPPORT_LEAD'] })).toBe(true);
    expect(isPrivilegedUser({ role: 'CUSTOMER' })).toBe(false);
    expect(extractUserRoles({ role: 'provider', roles: ['PROVIDER'] })).toContain('PROVIDER');

    await useAuthStore.getState().login({ id: 'a1', role: 'ADMIN' }, 'tok', 'ref', 'ADMIN');
    expect(useAuthStore.getState().isProfileComplete).toBe(true);
    expect(useAuthStore.getState().portalScope).toBe('ADMIN');
    await useAuthStore.getState().logout();
  });
});
