export type AdminTheme = "light" | "dark";

export const THEME_COOKIE = "ic-admin-theme";

export function readThemeCookie(header: string | null): AdminTheme {
  for (const part of header?.split(";") ?? []) {
    const [name, value] = part.trim().split("=");
    if (name === THEME_COOKIE && value === "dark") {
      return "dark";
    }
  }
  return "light";
}
