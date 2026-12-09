import { ReactNode } from "react"

export interface Props {
    children?: ReactNode
    loading: boolean
}

/*
 * Inline spinner for buttons. Drawn in `currentColor`, so it always matches
 * the text of the button it sits in (dark on the white glass buttons, white
 * on primary buttons, etc.) instead of a fixed theme colour that can vanish.
 */
const Loader = ({ children, loading }: Props) => {
    if (!loading) return <>{children}</>
    return (
        <span
            role="status"
            aria-label="Loading"
            className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-90"
        />
    )
}

export default Loader
