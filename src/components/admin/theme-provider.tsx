import { MoonIcon, SunIcon } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { type AdminTheme, THEME_COOKIE } from "@/lib/admin-theme";

interface ThemeContextValue {
  setTheme: (theme: AdminTheme) => void;
  theme: AdminTheme;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  children,
  initialTheme,
}: {
  children: ReactNode;
  initialTheme: AdminTheme;
}) {
  const [theme, updateTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  function setTheme(nextTheme: AdminTheme) {
    updateTheme(nextTheme);
    document.cookie = `${THEME_COOKIE}=${nextTheme}; Path=/admin; Max-Age=31536000; SameSite=Lax`;
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme doit être utilisé dans un ThemeProvider.");
  }
  return context;
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <Button
      aria-label={
        theme === "dark" ? "Passer en thème clair" : "Passer en thème sombre"
      }
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      size="icon"
      title={theme === "dark" ? "Thème clair" : "Thème sombre"}
      variant="ghost"
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
