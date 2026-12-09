import { ReactNode } from "react"
import Header from "./Header"
import Tabs from "./Tabs"
import { useLocation } from "react-router"
import { BASE_URL, useUserLinks } from "./links"
import DesktopHeaderActions from "../../base/DesktopHeaderActions"

export interface Props {
    children: ReactNode
}

const FULL_BLEED_PATHS = [BASE_URL, `${BASE_URL}/`, `${BASE_URL}/favourites`]

// Page titles shown on desktop, where the mobile header is replaced by the sidebar
const DESKTOP_TITLES: Record<string, string> = {
    [`${BASE_URL}/favourites`]: "Favourites",
}

// Pages that draw their own desktop header + panes (Messages, Settings)
const DESKTOP_PANE_PATHS = [`${BASE_URL}/chat`, `${BASE_URL}/settings`]

const Layout = ({ children }: Props) => {

    const { pathname } = useLocation()
    const links = useUserLinks()

    const isUser = pathname?.includes("user")
    const isFullBleed = FULL_BLEED_PATHS.includes(pathname)
    const path = pathname.replace(/\/$/, "")
    const desktopTitle = DESKTOP_TITLES[path]
    const isPane = DESKTOP_PANE_PATHS.includes(path)
    const padding = isFullBleed ? "" : isPane ? "px-4 md:px-0" : "px-4 md:px-8"

    return (
        // Fixed-height shell: nothing outside <main> is allowed to scroll
        <div className="flex h-dvh w-full flex-col overflow-hidden">
            {/* mobile only: desktop uses the sidebar */}
            <div className="md:hidden">
                <Header noMargin />
            </div>
            {/* The ONLY scroll container */}
            <main
                className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain ${padding}`}
                style={{ WebkitOverflowScrolling: "touch" }}
            >
                {desktopTitle && (
                    <div className={`hidden md:flex sticky top-0 z-20 mb-6 h-[var(--header-h)] items-center justify-between border-b border-text/10 bg-paper/70 backdrop-blur-xl ${isFullBleed ? "px-8" : "-mx-8 px-8"}`}>
                        <h1 className="text-xl font-semibold">{desktopTitle}</h1>
                        <DesktopHeaderActions />
                    </div>
                )}
                {children}
                <div className={`h-2 shrink-0 ${isPane ? "md:hidden" : ""}`} />
            </main>
            <Tabs links={isUser ? links : []} />
        </div>
    )
}

export default Layout
