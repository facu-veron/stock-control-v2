/** Extract a single route param value (Express 5 params can be string | string[]) */
export function param(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0];
  return value ?? "";
}
