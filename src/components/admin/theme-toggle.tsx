import { MoonIcon, SunIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export type AdminTheme = "light" | "dark";

export const THEME_COOKIE = "ic-admin-theme";

async function persist(theme: AdminTheme) {
  const year = 60 * 60 * 24 * 365;

  const store = (
    window as typeof window & {
      cookieStore?: {
        set: (options: Record<string, unknown>) => Promise<void>;
      };
    }
  ).cookieStore;
  if (store) {
    await store.set({
      expires: Date.now() + year * 1000,
      name: THEME_COOKIE,
      path: "/admin",
      sameSite: "lax",
      value: theme,
    });
  } else {
    document.cookie = `${THEME_COOKIE}=${theme}; path=/admin; max-age=${year}; samesite=lax`;
  }
  window.localStorage.setItem(THEME_COOKIE, theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
  document
    .querySelector(".admin-shell")
    ?.classList.toggle("dark", theme === "dark");
}

export function ThemeToggle({ initialTheme }: { initialTheme: AdminTheme }) {
  const [theme, setTheme] = useState<AdminTheme>(initialTheme);

  async function toggle() {
    const next: AdminTheme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    await persist(next);
  }

  return (
    <Button
      aria-label={
        theme === "dark" ? "Passer en thème clair" : "Passer en thème sombre"
      }
      onClick={toggle}
      size="icon"
      title={theme === "dark" ? "Thème clair" : "Thème sombre"}
      variant="ghost"
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}

export function readThemeCookie(header: string | null): AdminTheme {
  if (!header) {
    return "light";
  }
  for (const part of header.split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === THEME_COOKIE && value === "dark") {
      return "dark";
    }
  }
  return "light";
}
