import { http } from "@/shared/api/http-client";
import type { SingleResponse } from "@/shared/types/api.types";
import type { TenantSettings, SettingsFormData } from "../types/settings.types";

export const settingsService = {
  get: () =>
    http.get<SingleResponse<TenantSettings>>("/settings"),

  update: (data: SettingsFormData) =>
    http.put<SingleResponse<TenantSettings>>("/settings", data),
};
