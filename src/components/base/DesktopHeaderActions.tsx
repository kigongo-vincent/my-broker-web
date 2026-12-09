import { MoonIcon, SunIcon } from "@heroicons/react/24/outline"
import useSystemTheme from "../../hooks/theme"
import { useThemeStore } from "../../store/theme"
import DesktopAuthActions from "./DesktopAuthActions"

/* Light / dark switch; shows the theme you'd switch TO */
export const ThemeToggle = () => {
    const { theme } = useSystemTheme()
    const toggle = useThemeStore((s) => s.toggle)
    const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode"

    return (
        <button
            type="button"
            onClick={toggle}
            aria-label={label}
            title={label}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text/80 transition-colors hover:bg-pale hover:text-text active:opacity-100"
        >
            {theme === "dark"
                ? <SunIcon className="h-5 w-5" />
                : <MoonIcon className="h-5 w-5" />}
        </button>
    )
}

/* Right side of every desktop header: theme toggle + log in / sign up (when logged out) */
const DesktopHeaderActions = ({ className = "" }: { className?: string }) => (
    <div className={`hidden md:flex shrink-0 items-center gap-2 ${className}`}>
        <ThemeToggle />
        <DesktopAuthActions />
    </div>
)

export default DesktopHeaderActions
