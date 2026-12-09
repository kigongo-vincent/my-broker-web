import { applyTheme, useThemeStore } from "../store/theme";

/*
 * Applies the saved theme on startup and keeps the browser UI colour
 * (meta theme-color) in sync when the OS theme changes while the app
 * follows the system.
 */
export function initThemeColor() {
    applyTheme(useThemeStore.getState().pref);

    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
        const { pref } = useThemeStore.getState();
        if (pref === "system") applyTheme("system");
    });
}
