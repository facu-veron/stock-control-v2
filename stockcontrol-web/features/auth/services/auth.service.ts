import { http } from "@/shared/api/http-client";
import type { LoginCredentials, LoginResponse } from "../auth.types";

export const authService = {
  login: (credentials: LoginCredentials) =>
    http.post<LoginResponse>("/auth/login", credentials),
};
