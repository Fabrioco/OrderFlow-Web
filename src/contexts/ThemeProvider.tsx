"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
export type FontScale = "normal" | "large" | "extra";

const SCALES: Record<FontScale, string> = {
  normal: "1",
  large: "1.15",
  extra: "1.3",
};

interface ThemeContextValue {
  theme: Theme;
  toggle: () => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggle: () => {},
  fontScale: "normal",
  setFontScale: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [fontScale, setFontScaleState] = useState<FontScale>("normal");

  // Lê preferência salva ou do sistema na primeira vez
  useEffect(() => {
    const savedTheme = localStorage.getItem("of-theme") as Theme | null;
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      // Ignora prefers-color-scheme no primeiro acesso e usa light como padrão
      setTheme("light");
      document.documentElement.setAttribute("data-theme", "light");
    }

    const savedScale = localStorage.getItem("of-font-scale") as FontScale | null;
    if (savedScale && SCALES[savedScale]) {
      setFontScaleState(savedScale);
      document.documentElement.style.setProperty("--font-scale", SCALES[savedScale]);
    }
  }, []);

  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("of-theme", next);
  };

  const setFontScale = (scale: FontScale) => {
    setFontScaleState(scale);
    document.documentElement.style.setProperty("--font-scale", SCALES[scale]);
    localStorage.setItem("of-font-scale", scale);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle, fontScale, setFontScale }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
