import { ReactNode, useState } from "react"
import { NavLink, useNavigate } from "react-router"
import Lineicons from "@lineiconshq/react-lineicons"
import { BadgeDecagramPercentSolid, Download1Solid, Locked2Solid, PhoneSolid, PowerButtonSolid, Shield2CheckSolid, TargetUserSolid } from "@lineiconshq/free-icons"
import { useInstallItem } from "../../../hooks/installItem"
import { ChevronRightIcon } from "@heroicons/react/20/solid"
import { UserI, useUserStore } from "../../../store/auth"
import { useIsDesktop } from "../../../hooks/media"
import DesktopPageHeader from "../../base/DesktopPageHeader"
import Sheet from "../../base/Sheet"
import Avatar from "../../base/Avatar"

/*
 * Settings on desktop (WhatsApp desktop style): one page with the settings
 * list on the left and the chosen section on the right, under the shared
 * page header. Account / Verification / Phone / Privacy render inside the
 * right pane (their own mobile header is hidden there, see index.css).
 * On phones this just renders the page as before.
 */

export const SETTINGS_ITEMS = [
    { path: "/account", icon: TargetUserSolid, title: "Profile & account", caption: "Name, email, photo and broker details" },
    { path: "/verification", icon: BadgeDecagramPercentSolid, title: "ID verification", caption: "Earn a verification badge" },
    { path: "/phone", icon: PhoneSolid, title: "Change phone number", caption: "Move your account to another number" },
    { path: "/privacy", icon: Locked2Solid, title: "Privacy", caption: "Choose what people can see about you" },
    { path: "/permissions", icon: Shield2CheckSolid, title: "App permissions", caption: "Camera and location access" },
]

const SettingsNav = () => {
    const { user, logout } = useUserStore()
    const u = user as UserI
    const navigate = useNavigate()
    const [confirmLogout, setConfirmLogout] = useState(false)
    const installItem = useInstallItem()

    return (
        <aside className="flex w-[22rem] shrink-0 flex-col gap-2 overflow-y-auto border-r border-text/10 p-4 xl:w-[26rem]">
            {/* who you are */}
            <button onClick={() => navigate("/account")} className="mb-2 flex items-center gap-4 rounded-2xl p-3 text-left hover:bg-pale">
                <Avatar name={u?.name} photo={u?.photo} className="h-14 w-14" textClassName="text-lg" />
                <span className="min-w-0">
                    <span className="block truncate text-lg font-semibold">{u?.name || "Your account"}</span>
                    <span className="block truncate text-sm text-text/60">{u?.phone || u?.email || "Edit your profile"}</span>
                </span>
            </button>

            {SETTINGS_ITEMS.map((item) => (
                <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-pale ${isActive ? "bg-pale" : ""}`}
                >
                    {({ isActive }) => (
                        <>
                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isActive ? "bg-primary/15 text-primary" : "bg-pale text-text/70"}`}>
                                <Lineicons icon={item.icon} size={20} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block font-medium">{item.title}</span>
                                <span className="block truncate text-sm text-text/60">{item.caption}</span>
                            </span>
                            <ChevronRightIcon className="h-5 w-5 shrink-0 text-text/30" />
                        </>
                    )}
                </NavLink>
            ))}

            {/* install the app (PWA) */}
            <button
                onClick={installItem.onPress}
                disabled={installItem.installed}
                className="flex items-center gap-4 rounded-xl px-3 py-3 text-left transition-colors hover:bg-pale disabled:hover:bg-transparent"
            >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pale text-text/70">
                    <Lineicons icon={Download1Solid} size={20} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block font-medium">{installItem.title}</span>
                    <span className="block truncate text-sm text-text/60">{installItem.caption}</span>
                </span>
            </button>
            {installItem.sheet}

            <button onClick={() => setConfirmLogout(true)} className="mt-2 flex items-center gap-4 rounded-xl px-3 py-3 text-left text-danger transition-colors hover:bg-danger/5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/10">
                    <Lineicons icon={PowerButtonSolid} size={20} />
                </span>
                <span className="font-medium">Log out</span>
            </button>

            <Sheet open={confirmLogout} onDismiss={() => setConfirmLogout(false)}>
                <div className="px-2 pb-8 pt-8">
                    <p className="text-xl font-semibold">Log out?</p>
                    <p className="mt-1 text-text/70">You'll need your phone number and pin to sign back in.</p>
                    <div className="mt-6 flex gap-3">
                        <button onClick={() => setConfirmLogout(false)} className="btn flex-1 rounded-full bg-pale">Cancel</button>
                        <button onClick={() => logout()} className="btn flex-1 rounded-full bg-danger text-white">Log out</button>
                    </div>
                </div>
            </Sheet>
        </aside>
    )
}

interface Props {
    children: ReactNode
    /** section title shown above the right pane's content */
    title?: string
}

const SettingsPane = ({ children, title }: Props) => {
    const isDesktop = useIsDesktop()
    if (!isDesktop) return <>{children}</>

    return (
        <div className="flex h-dvh flex-col">
            <DesktopPageHeader title="Settings" />
            <div className="flex min-h-0 flex-1">
                <SettingsNav />
                {/* contains the section's own fixed elements; its mobile header is hidden */}
                <section className="settings-pane relative min-w-0 flex-1 overflow-y-auto [transform:translateZ(0)]">
                    <div className="max-w-3xl px-10 py-8">
                        {title && <h2 className="mb-6 text-2xl font-semibold">{title}</h2>}
                        {children}
                    </div>
                </section>
            </div>
        </div>
    )
}

export default SettingsPane
