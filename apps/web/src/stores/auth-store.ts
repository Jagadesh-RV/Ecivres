import { create } from 'zustand';
import { client } from '../lib/axios';
import {
  clearStoredAuth,
  detectPortalScope,
  getStoredAuth,
  PortalScope,
  setStoredAuth,
} from '../lib/auth-storage';

interface User {
  id: string;
  email: string;
  role: string;
  hasCustomerProfile: boolean;
  hasProviderProfile: boolean;
  [key: string]: any;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isProfileComplete: boolean;
  isLoading: boolean;
  login: (
    userData: User,
    accessToken: string,
    refreshToken: string,
    portalOverride?: PortalScope,
  ) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  updateUser: (userData: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isProfileComplete: false,
  isLoading: true,
  login: async (userData, accessToken, refreshToken, portalOverride) => {
    const inferredScope: PortalScope =
      portalOverride ||
      detectPortalScope() ||
      (userData.role === 'ADMIN'
        ? 'ADMIN'
        : userData.role === 'PROVIDER'
          ? 'PROVIDER'
          : 'CUSTOMER');

    setStoredAuth(
      { access_token: accessToken, refresh_token: refreshToken },
      inferredScope,
    );

    const isProfileComplete =
      userData.hasCustomerProfile ||
      userData.hasProviderProfile ||
      userData.role === 'ADMIN' ||
      false;

    set({ user: userData, isAuthenticated: true, isProfileComplete, isLoading: false });
  },

  logout: async () => {
    try {
      const tokens = getStoredAuth();
      if (tokens?.refresh_token) {
        await client.post('/auth/logout', { refresh_token: tokens.refresh_token });
      }
    } catch {
      // Ignore errors on logout
    } finally {
      clearStoredAuth();
      set({ user: null, isAuthenticated: false, isProfileComplete: false, isLoading: false });
    }
  },

  restoreSession: async () => {
    try {
      const tokens = getStoredAuth();
      if (tokens?.access_token) {
        try {
          const response = await client.get('/users/me');
          const userData = response.data;
          const isProfileComplete =
            userData.hasCustomerProfile ||
            userData.hasProviderProfile ||
            userData.role === 'ADMIN' ||
            false;
          set({ user: userData, isAuthenticated: true, isProfileComplete, isLoading: false });
        } catch (err: any) {
          const status = err?.response?.status;
          if (status === 401 || status === 403) {
            clearStoredAuth();
          }
          set({ isAuthenticated: false, isProfileComplete: false, isLoading: false });
        }
      } else {
        set({ isAuthenticated: false, isProfileComplete: false, isLoading: false });
      }
    } catch {
      set({ isAuthenticated: false, isProfileComplete: false, isLoading: false });
    }
  },

  updateUser: (userData) => {
    const isProfileComplete =
      userData.hasCustomerProfile ||
      userData.hasProviderProfile ||
      userData.role === 'ADMIN' ||
      false;
    set({ user: userData, isProfileComplete });
  },
}));
