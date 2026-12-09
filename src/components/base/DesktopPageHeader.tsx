import { ReactNode } from "react"
import { useLocation, useNavigate } from "react-router"
import { ArrowLeftIcon } from "@heroicons/react/20/solid"
import DesktopHeaderActions from "./DesktopHeaderActions"

/*
 * The desktop page header used across the app (same as Home's): shared
 * height (--header-h), divider line, frosted background, title on the left,
 * theme toggle + log in / sign up on the right.
 */
interface Props {
    title?: ReactNode
    back?: boolean
    children?: ReactNode
}

const DesktopPageHeader = ({ title, back, children }: Props) => {
    const navigate = useNavigate()
    const location = useLocation()
    const goBack = () => (location.key === "default" ? navigate("/", { replace: true }) : navigate(-1))

    return (
        <header className="sticky top-0 z-20 flex h-[var(--header-h)] shrink-0 items-center justify-between gap-4 border-b border-text/10 bg-paper/70 px-8 backdrop-blur-xl backdrop-saturate-150">
            <div className="flex min-w-0 items-center gap-3">
                {back && (
                    <button onClick={goBack} aria-label="Go back" className="-ml-3 flex items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-pale">
                        <ArrowLeftIcon className="h-5 w-5" />
                    </button>
                )}
                {typeof title === "string" ? <h1 className="truncate text-xl font-semibold">{title}</h1> : title}
            </div>
            {children}
            <DesktopHeaderActions />
        </header>
    )
}

export default DesktopPageHeader
