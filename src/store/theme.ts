import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/*
 * Theme preference. "system" follows the OS (the default); "light" / "dark"
 * are an explicit choice from the theme toggle, applied as
 * <html data-theme="..."> (palettes live in index.css).
 */

export type ThemePref = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

// browser UI colour per theme; desktop dark uses the black range (see index.css)
const metaColor = (theme: ResolvedTheme) =>
    theme === "light"
        ? "#ffffff"
        : typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches
            ? "#0a0a0a"
            : "#0d121b";

const systemTheme = (): ResolvedTheme =>
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";

export const resolveTheme = (pref: ThemePref): ResolvedTheme =>
    pref === "system" ? systemTheme() : pref;

/** Puts the preference on <html> and keeps the browser UI colour in sync */
export const applyTheme = (pref: ThemePref) => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (pref === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", pref);

    // index.html ships one theme-color per colour scheme (media queries).
    // Following the system: each keeps its own colour. Explicit choice: both
    // get the chosen colour so the browser UI matches the page.
    const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    if (metas.length === 0) {
        const meta = document.createElement("meta");
        meta.name = "theme-color";
        meta.content = metaColor(resolveTheme(pref));
        document.head.appendChild(meta);
        return;
    }
    metas.forEach((meta) => {
        meta.content = pref === "system"
            ? metaColor(meta.media.includes("dark") ? "dark" : meta.media ? "light" : systemTheme())
            : metaColor(pref);
    });
};

interface ThemeStore {
    pref: ThemePref;
    setPref: (pref: ThemePref) => void;
    /** flips between light and dark based on what is showing now */
    toggle: () => void;
}

export const useThemeStore = create<ThemeStore>()(
    persist(
        (set, get) => ({
            pref: "system",
            setPref: (pref) => {
                applyTheme(pref);
                set({ pref });
            },
            toggle: () => {
                const next: ResolvedTheme = resolveTheme(get().pref) === "dark" ? "light" : "dark";
                applyTheme(next);
                set({ pref: next });
            },
        }),
        {
            name: "theme_pref",
            storage: createJSONStorage(() => localStorage),
            // apply the saved choice as soon as it is read back
            onRehydrateStorage: () => (state) => applyTheme(state?.pref ?? "system"),
        }
    )
);
