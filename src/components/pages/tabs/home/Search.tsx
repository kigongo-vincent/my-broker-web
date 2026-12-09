import { AdjustmentsHorizontalIcon } from "@heroicons/react/20/solid"
import { Search1Outlined } from "@lineiconshq/free-icons"
import Lineicons from "@lineiconshq/react-lineicons"
import { InputHTMLAttributes } from "react"
import { useNavigate } from "react-router"
import { useUserStore } from "../../../../store/auth"
import { useAppStore } from "../../../../store/app"
import { useIsDesktop } from "../../../../hooks/media"
import { useFilterSidebar } from "./FilterSidebar"
// import Bot from "../../../../assets/bot.webp"

export interface Props extends InputHTMLAttributes<HTMLInputElement> {
    filter?: boolean
    handleSubmit?: () => void
}

const Search = ({ filter, className, value, handleSubmit, ...attr }: Props) => {

    const navigate = useNavigate()
    const { token } = useUserStore()
    const { LoginPrompt } = useAppStore()
    const isDesktop = useIsDesktop()
    const toggleSidebar = useFilterSidebar((s) => s.toggle)
    const filterAction = () => {
        // desktop: filters are a sidebar beside the results
        if (isDesktop) {
            toggleSidebar()
            return
        }
        if (token == "") {
            LoginPrompt("filters", { path: "/filters" })
            return
        }

        navigate(`/filters`)

    }

    const onFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        handleSubmit?.()
    }

    return (
        <form
            onSubmit={onFormSubmit}
            className="bg-pale w-full rounded-full h-15 md:h-11 flex gap-3 items-center px-5">
            <Lineicons icon={Search1Outlined} className="h-[5.5vw] w-[5.5vw] sm:h-6 sm:w-6" />
            <input
                data-keep-keyboard
                type="text" value={value} placeholder="search for rentals" className={`flex-1 outline-0 ${className}`} {...attr} />
            {
                filter &&
                <AdjustmentsHorizontalIcon type="button" onClick={filterAction} className="h-[6.5vw] min-h-[6.5vw] w-[6.5vw] min-w-[6.5vw] sm:h-7 sm:min-h-7 sm:w-7 sm:min-w-7 cursor-pointer" />

            }
            {/* <img src={Bot} onClick={() => navigate(`/chat-filter`)} className="min-h-12 min-w-12 h-12 w-12" alt="" /> */}
        </form>
    )
}

export default Search