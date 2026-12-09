import { useEffect, useState } from "react"

const DESKTOP_QUERY = "(min-width: 768px)"

const matches = (query: string) =>
    typeof window !== "undefined" && window.matchMedia(query).matches

export const useMediaQuery = (query: string) => {
    const [match, setMatch] = useState(() => matches(query))

    useEffect(() => {
        const mql = window.matchMedia(query)
        const onChange = () => setMatch(mql.matches)
        onChange()
        mql.addEventListener("change", onChange)
        return () => mql.removeEventListener("change", onChange)
    }, [query])

    return match
}

// Same breakpoint as Tailwind's `md`, where the desktop layout kicks in
export const useIsDesktop = () => useMediaQuery(DESKTOP_QUERY)
