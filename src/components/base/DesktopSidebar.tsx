import { useLocation, useNavigate } from "react-router"
import Lineicons from "@lineiconshq/react-lineicons"
import { PlusSolid } from "@lineiconshq/free-icons"
import LogoIcon from "../../assets/app-icon.webp"
import { useAppStore } from "../../store/app"
import { UserI, useUserStore } from "../../store/auth"
import { useUserLinks } from "../pages/tabs/links"
import { LinkI } from "../pages/tabs/Tab"
import Avatar from "./Avatar"

/*
 * Left navigation for tablet / desktop (md and up). Replaces the mobile
 * header + bottom tabs. Collapses to icons only between md and lg.
 */

const SidebarLink = (t: LinkI) => {
    const { pathname } = useLocation()
    const navigate = useNavigate()
    const { token } = useUserStore()
    const { LoginPrompt, unread, setRefresh } = useAppStore()

    const isActive = pathname === t.path || pathname === t.path + "/"
    const badge = t.label === "messages" ? unread : t.badge
    const showBadge = typeof badge === "number" ? badge > 0 : Boolean(badge)

    const onClick = () => {
        // clicking home while on home refreshes the feed (same as the mobile tab)
        if (t.label === "home" && isActive) {
            setRefresh?.(true)
            return
        }
        if (token !== "" || t.label === "home") {
            navigate(t.path)
            return
        }
        LoginPrompt(t.label || "", { path: t.path })
    }

    return (
        <button
            onClick={onClick}
            title={t.label}
            className={`relative flex h-12 w-full items-center justify-center lg:justify-start gap-4 rounded-xl px-3 capitalize transition-colors active:opacity-100 ${isActive
                ? "bg-primary/10 text-primary font-semibold"
                : "text-text/70 hover:bg-pale hover:text-text"
                }`}
        >
            <span className="flex h-6 w-6 items-center justify-center">{t.icon}</span>
            <span className="hidden lg:inline">{t.label}</span>
            {showBadge && (
                <span data-round className="absolute left-7 top-1.5 lg:static lg:ml-auto min-w-5 h-5 px-1.5 rounded-full bg-danger text-white text-xs font-medium flex items-center justify-center">
                    {typeof badge === "number" && badge > 99 ? "99+" : badge}
                </span>
            )}
        </button>
    )
}

const DesktopSidebar = () => {
    const navigate = useNavigate()
    const links = useUserLinks()
    const { token, user, getUser } = useUserStore()
    const { LoginPrompt } = useAppStore()
    const isAuthenticated = token !== ""

    // the "+" upload link becomes a dedicated call-to-action button
    const navLinks = links.filter((l) => !l.path.includes("upload"))

    const goUpload = () => (isAuthenticated ? navigate("/upload") : LoginPrompt("upload", { path: "/upload" }))

    return (
        <aside className="hidden md:flex h-full w-20 lg:w-64 shrink-0 flex-col border-r border-text/10 bg-paper">
            {/* same height + divider as the page header next to it */}
            <button
                onClick={() => navigate("/")}
                className="flex h-[var(--header-h)] shrink-0 items-center justify-center lg:justify-start gap-3 border-b border-text/10 px-3 lg:px-5 active:opacity-100"
            >
                <img src={LogoIcon} alt="" className="h-10 w-10" />
                <span className="hidden lg:inline black-ops-one-regular text-xl">My Broker</span>
            </button>

            <div className="flex min-h-0 flex-1 flex-col gap-4 px-3 py-5 lg:px-4">

            <nav className="flex flex-col gap-1">
                {navLinks.map((l) => <SidebarLink key={l.path} {...l} />)}
            </nav>

            <button
                onClick={goUpload}
                title="List a property"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-white font-medium"
            >
                <Lineicons icon={PlusSolid} />
                <span className="hidden lg:inline">List a property</span>
            </button>

            <div className="mt-auto">
                {isAuthenticated ? (
                    <button
                        onClick={() => navigate(`/profile/${getUser()?.ID}`)}
                        className="flex w-full items-center justify-center lg:justify-start gap-3 rounded-xl p-2 hover:bg-pale active:opacity-100"
                    >
                        <Avatar name={(user as UserI)?.name} photo={(user as UserI)?.photo} className="h-10 w-10" textClassName="text-sm" />
                        <span className="hidden lg:flex min-w-0 flex-col items-start">
                            <span className="truncate max-w-full font-medium">{(user as UserI)?.name || "My profile"}</span>
                            <span className="text-xs text-text/50">View profile</span>
                        </span>
                    </button>
                ) : null /* logged out: log in / sign up live in the page header */}
            </div>
            </div>
        </aside>
    )
}

export default DesktopSidebar
