import { create } from 'zustand';
import * as Keychain from 'react-native-keychain';
import client from '../services/api/client';

export type PortalScope = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';

const ADMIN_ROLES = new Set([
  'ADMIN',
  'PLATFORM_ADMIN',
  'SUPER_ADMIN',
  'SUPPORT_LEAD',
  'MARKETPLACE_MANAGER',
  'DEPARTMENT_MANAGER',
  'MODERATOR',
]);

export function extractUserRoles(userData: any): string[] {
  const raw: string[] = [];
  if (typeof userData?.role === 'string') raw.push(userData.role);
  if (Array.isArray(userData?.roles)) raw.push(...userData.roles);
  return raw.map((r) => String(r).toUpperCase());
}

export function isPrivilegedUser(userData: any): boolean {
  return extractUserRoles(userData).some((r) => ADMIN_ROLES.has(r));
}

function computeProfileComplete(userData: any): boolean {
  if (!userData) return false;
  return Boolean(
    userData.hasCustomerProfile || userData.hasProviderProfile || isPrivilegedUser(userData),
  );
}

interface AuthState {
  user: any | null;
  portalScope: PortalScope | null;
  isAuthenticated: boolean;
  isProfileComplete: boolean;
  isLoading: boolean;
  login: (
    userData: any,
    accessToken: string,
    refreshToken: string,
    portal?: PortalScope,
  ) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  updateUser: (userData: any) => void;
  setPortalScope: (portal: PortalScope | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  portalScope: null,
  isAuthenticated: false,
  isProfileComplete: false,
  isLoading: true,
  login: async (userData, accessToken, refreshToken, portal) => {
    await Keychain.setGenericPassword(
      'auth',
      JSON.stringify({
        access_token: accessToken,
        refresh_token: refreshToken,
        portalScope: portal || null,
      }),
    );

    const isProfileComplete = computeProfileComplete(userData);
    set({
      user: userData,
      portalScope: portal || null,
      isAuthenticated: true,
      isProfileComplete,
      isLoading: false,
    });
  },

  logout: async () => {
    try {
      const credentials = await Keychain.getGenericPassword();
      if (credentials) {
        const tokens = JSON.parse(credentials.password);
        if (tokens.refresh_token) {
          await client.post('/auth/logout', { refresh_token: tokens.refresh_token });
        }
      }
    } catch {
      // Ignore errors on logout
    } finally {
      await Keychain.resetGenericPassword();
      set({
        user: null,
        portalScope: null,
        isAuthenticated: false,
        isProfileComplete: false,
        isLoading: false,
      });
    }
  },

  restoreSession: async () => {
    try {
      const credentials = await Keychain.getGenericPassword();
      if (credentials) {
        const tokens = JSON.parse(credentials.password);
        if (tokens.access_token) {
          try {
            const response = await client.get('/users/me');
            const userData = response.data;
            const isProfileComplete = computeProfileComplete(userData);
            set({
              user: userData,
              portalScope: tokens.portalScope || null,
              isAuthenticated: true,
              isProfileComplete,
              isLoading: false,
            });
          } catch {
            await Keychain.resetGenericPassword();
            set({
              portalScope: null,
              isAuthenticated: false,
              isProfileComplete: false,
              isLoading: false,
            });
          }
        } else {
          set({
            portalScope: null,
            isAuthenticated: false,
            isProfileComplete: false,
            isLoading: false,
          });
        }
      } else {
        set({
          portalScope: null,
          isAuthenticated: false,
          isProfileComplete: false,
          isLoading: false,
        });
      }
    } catch {
      set({
        portalScope: null,
        isAuthenticated: false,
        isProfileComplete: false,
        isLoading: false,
      });
    }
  },

  fetchCurrentUser: async () => {
    try {
      const response = await client.get('/users/me');
      const userData = response.data;
      const isProfileComplete = computeProfileComplete(userData);
      set({ user: userData, isAuthenticated: true, isProfileComplete });
    } catch {
      // Preserve existing state
    }
  },

  updateUser: (userData) => {
    const isProfileComplete = computeProfileComplete(userData);
    set({ user: userData, isProfileComplete });
  },

  setPortalScope: (portalScope) => set({ portalScope }),
}));
