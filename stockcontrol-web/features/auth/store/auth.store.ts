import { create } from "zustand";
import type { AuthUser } from "../auth.types";

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isHydrated: boolean;
  setSession: (user: AuthUser, token: string) => void;
  clearSession: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isHydrated: false,

  setSession: (user, token) => {
    localStorage.setItem("sc_token", token);
    localStorage.setItem("sc_user", JSON.stringify(user));
    // Also set cookie for middleware SSR auth check
    document.cookie = `sc_token=${token}; path=/; SameSite=Lax`;
    set({ user, token });
  },

  clearSession: () => {
    localStorage.removeItem("sc_token");
    localStorage.removeItem("sc_user");
    document.cookie = "sc_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    set({ user: null, token: null });
  },

  hydrate: () => {
    const token = localStorage.getItem("sc_token");
    const raw = localStorage.getItem("sc_user");
    const user = raw ? (JSON.parse(raw) as AuthUser) : null;
    set({ user, token, isHydrated: true });
  },
}));
