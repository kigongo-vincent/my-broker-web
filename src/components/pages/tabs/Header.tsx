import { Activity } from "react"
import { useAppStore } from "../../../store/app"
import { UserI, useUserStore } from "../../../store/auth"
import Logo from "../../base/Logo"
import { useNavigate, useLocation } from "react-router"
import DesktopHeaderActions from "../../base/DesktopHeaderActions"
import Avatar from "../../base/Avatar"
import { ArrowLeftIcon } from "@heroicons/react/20/solid"

export interface props {
    back?: boolean
    title?: string
    caption?: string
    noblur?: boolean
    noMargin?: boolean
}
// @ts-ignore
const Header = ({ back, title, noMargin, noblur, caption }: props) => {

    const { token, user, getUser } = useUserStore()
    const { LoginPrompt } = useAppStore()
    const navigate = useNavigate()
    const location = useLocation()

    // "default" means this is the first page of the session (opened from a
    // shared link, a new tab, etc.), so there is no in-app page to go back to.
    function handleBack(): void {
        if (location.key === "default") {
            navigate("/", { replace: true })
        } else {
            navigate(-1)
        }
    }

    function handleProfileClick(): void {

        if (token != "") {
            navigate(`/profile/${getUser()?.ID}`)
        } else {
            LoginPrompt("profile", { action: "open-profile" })
        }

    }

    return (
        <>
            <div className={`app-header fixed max-h-[9vh] min-h-[9vh] md:h-[var(--header-h)] md:min-h-[var(--header-h)] md:max-h-[var(--header-h)] border-b border-text/10 z-50 bg-paper top-0 w-full h-[8vh] flex items-center justify-between px-4 md:px-8`}>

                {/* Same layout on every mobile page (matches Home): left slot, centred
                    title, avatar on the right. Side slots are the same width so the
                    title stays centred. */}

                {/* left: logo on top-level pages, round back button elsewhere */}
                <div className="flex w-12 shrink-0 items-center md:w-auto">
                    {
                        !back
                            ?
                            <Logo className="h-11 w-11 object-contain md:h-10 md:w-10" />
                            :
                            <button
                                onClick={handleBack}
                                aria-label="Go back"
                                className="flex h-11 w-11 items-center justify-center rounded-full bg-pale md:h-10 md:w-auto md:gap-2 md:bg-transparent md:px-3 md:font-medium md:hover:bg-pale"
                            >
                                <ArrowLeftIcon className="h-5 w-5" />
                                <span className="hidden md:inline">Back</span>
                            </button>
                    }
                </div>

                {/* centre: page title, or the brand */}
                <div className="min-w-0 flex-1 px-2 text-center">
                    {
                        !title
                            ?
                            <p className='font-semibold black-ops-one-regular text-xl'>My Broker</p>
                            :
                            <>
                                <p className='truncate text-lg font-semibold capitalize leading-tight'>{title}</p>
                                {caption && <p className='truncate text-sm text-text/60'>{caption}</p>}
                            </>
                    }
                </div>

                {/* right (mobile): your avatar on every page. Desktop: the sidebar has
                    it, so the theme toggle + log in / sign up show instead */}
                <div className="flex w-12 shrink-0 justify-end md:hidden">
                    <Avatar name={(user as UserI)?.name} photo={(user as UserI)?.photo} onClick={handleProfileClick} className="h-11 w-11" />
                </div>
                <DesktopHeaderActions />
            </div>
            <Activity mode={noMargin ? "hidden" : "visible"}>
                <div className="app-header-spacer min-h-[9vh] md:min-h-[var(--header-h)] shrink-0"></div>
            </Activity>
        </>

    )
}

export default Header