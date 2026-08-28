import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';
import { authService } from '@/services/authService';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrating: boolean;

  hydrateSession: () => Promise<void>;
  login: (email: string, accessCode: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
  setOnboardingSeen: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isHydrating: true,

      hydrateSession: async () => {
        set({ isHydrating: true });
        try {
          const user = await authService.validateSession();
          if (user) {
            set({ user, isAuthenticated: true, isHydrating: false });
          } else {
            set({ user: null, isAuthenticated: false, isHydrating: false });
          }
        } catch {
          set({ user: null, isAuthenticated: false, isHydrating: false });
        }
      },

      login: async (email: string, accessCode: string) => {
        set({ isLoading: true });
        try {
          const response = await authService.login({ email, access_code: accessCode });
          set({
            user: response.user,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        await authService.logout();
        set({ user: null, isAuthenticated: false });
      },

      refreshUser: async () => {
        const user = await authService.validateSession();
        if (user) {
          set({ user, isAuthenticated: true });
        } else {
          set({ user: null, isAuthenticated: false });
        }
      },

      updateUser: async (userData: Partial<User>) => {
        const updatedUser = await authService.updateProfile(userData);
        set({ user: updatedUser });
      },

      setOnboardingSeen: async () => {
        await authService.markOnboardingSeen();
        set((state) => ({
          user: state.user ? { ...state.user, has_seen_onboarding: true } : null,
        }));
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.isHydrating = true;
        }
      },
    },
  ),
);
