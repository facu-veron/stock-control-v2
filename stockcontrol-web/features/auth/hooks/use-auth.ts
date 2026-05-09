"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authService } from "../services/auth.service";
import { useAuthStore } from "../store/auth.store";
import type { LoginCredentials } from "../auth.types";
import { ApiError } from "@/shared/api/http-client";

export function useAuth() {
  const router = useRouter();
  const { user, setSession, clearSession } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login(credentials: LoginCredentials) {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authService.login(credentials);
      setSession(res.data.user, res.data.token);
      router.refresh();
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Email o contraseña incorrectos");
      } else {
        console.error("Error al iniciar sesión:", err);
        setError("Error al iniciar sesión. Intentá de nuevo.",);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function logout() {
    clearSession();
    router.push("/auth");
  }

  return { user, isLoading, error, login, logout };
}
