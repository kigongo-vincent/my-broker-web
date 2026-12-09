import { useMemo } from "react"
import Lineicons from "@lineiconshq/react-lineicons"
import { Gear1Solid, HeartSolid, Home2Solid, Message2Solid, PlusSolid } from "@lineiconshq/free-icons"
import { useAppStore } from "../../../store/app"
import { LinkI } from "./Tab"

export const BASE_URL = "/tabs/user"

// Main navigation, shared by the mobile bottom tabs and the desktop sidebar.
export const useUserLinks = (): LinkI[] => {
    const { favouritesCount, setRefresh } = useAppStore()

    return useMemo(() => [
        {
            icon: <Lineicons icon={Home2Solid} />,
            path: `${BASE_URL}`,
            label: "home",
            action: () => setRefresh?.(true),
        },
        {
            icon: <Lineicons icon={Message2Solid} />,
            path: `${BASE_URL}/chat`,
            label: "messages",
        },
        {
            icon: <Lineicons icon={PlusSolid} />,
            path: `/upload`,
        },
        {
            icon: <Lineicons icon={HeartSolid} />,
            path: `${BASE_URL}/favourites`,
            label: "favourites",
            badge: favouritesCount,
        },
        {
            icon: <Lineicons icon={Gear1Solid} />,
            path: `${BASE_URL}/settings`,
            label: "settings",
        },
    ], [favouritesCount, setRefresh])
}
