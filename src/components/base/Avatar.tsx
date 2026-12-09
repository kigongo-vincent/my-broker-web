import { useEffect, useState } from "react"
import { UserIcon } from "@heroicons/react/24/solid"

/*
 * Avatar with a Google-style fallback: when there's no photo (or it fails to
 * load) show the person's initials on a colour picked from their name, so the
 * same person always gets the same colour. The palette is mid-tone (white
 * initials pass contrast) and stands out on both light and dark surfaces.
 */

const PALETTE = [
    "#1A73E8", // blue
    "#D93025", // red
    "#188038", // green
    "#B06000", // amber (darkened for white text)
    "#9334E6", // purple
    "#007B83", // teal
    "#C2185B", // pink
    "#3949AB", // indigo
    "#00796B", // dark teal
    "#E8710A", // orange
    "#5E35B1", // deep purple
    "#546E7A", // blue grey
]

export const initialsOf = (name?: string) => {
    const parts = (name || "").trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return "?"
    const first = parts[0][0] ?? ""
    const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : ""
    return (first + last).toUpperCase()
}

export const avatarColor = (seed?: string) => {
    const s = (seed || "?").toLowerCase()
    let hash = 0
    for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0
    return PALETTE[hash % PALETTE.length]
}

// the old generic placeholder image counts as "no photo"
export const isRealPhoto = (url?: string) =>
    Boolean(url && url.trim() && !/fallback|default-avatar|avatar-placeholder|avatar.dark/i.test(url))

interface Props {
    name?: string
    photo?: string
    /** Tailwind size classes, e.g. "h-12 w-12" */
    className?: string
    /** text size for the initials */
    textClassName?: string
    onClick?: () => void
}

const Avatar = ({ name, photo, className = "h-12 w-12", textClassName = "text-base", onClick }: Props) => {
    const [failed, setFailed] = useState(false)
    useEffect(() => setFailed(false), [photo])

    const showPhoto = isRealPhoto(photo) && !failed
    // no name (e.g. a guest): neutral person icon instead of a coloured "?"
    const anonymous = !name?.trim()

    return (
        <span
            onClick={onClick}
            data-avatar
            role={onClick ? "button" : undefined}
            aria-label={name ? `${name}'s profile picture` : "profile picture"}
            className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full ${onClick ? "cursor-pointer" : ""} ${className}`}
            style={showPhoto || anonymous ? undefined : { backgroundColor: avatarColor(name) }}
        >
            {showPhoto ? (
                <img src={photo} alt="" onError={() => setFailed(true)} className="h-full w-full object-cover" />
            ) : anonymous ? (
                <span className="flex h-full w-full items-center justify-center bg-text/10 text-text/50">
                    <UserIcon className="h-3/5 w-3/5" />
                </span>
            ) : (
                <span className={`font-semibold leading-none tracking-wide text-white ${textClassName}`}>{initialsOf(name)}</span>
            )}
        </span>
    )
}

export default Avatar
