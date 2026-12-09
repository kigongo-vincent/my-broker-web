import { useEffect, useState } from "react";
import { resolveTheme, useThemeStore } from "../store/theme";

export type Themetype = "dark" | "light";

/**
 * The theme actually showing: the toggle's explicit choice if there is one,
 * otherwise the OS setting (kept live).
 */
const useSystemTheme = () => {
  const pref = useThemeStore((s) => s.pref);
  const [system, setSystem] = useState<Themetype>(() => resolveTheme("system"));

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e: MediaQueryListEvent) => setSystem(e.matches ? "dark" : "light");
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const theme: Themetype = pref === "system" ? system : pref;
  return { theme };
};

export default useSystemTheme;
