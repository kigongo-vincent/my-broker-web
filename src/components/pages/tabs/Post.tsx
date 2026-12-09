import { Get as ApiGet } from "../../../../api/index"
import Lineicons from "@lineiconshq/react-lineicons"
import { BaseI, UserI, useUserStore } from "../../../store/auth"
import Modal from "../../base/Modal"
import {
    HeartOutlined,
    HeartSolid,
    MapMarker1Solid,
    Message2Outlined,
    Telephone1Solid,
    WhatsappOutlined
} from "@lineiconshq/free-icons"
import { Activity, ReactNode, useEffect, useMemo, useRef, useState } from "react"
import { CheckBadgeIcon, ChevronLeftIcon, ChevronRightIcon, EllipsisVerticalIcon, ShareIcon } from "@heroicons/react/20/solid"
import { Bed, Bathtub, Toilet } from "@phosphor-icons/react"
import { TextCropper } from "../../../utils/text"
import { useNavigate } from "react-router"
import { useAppStore } from "../../../store/app"
import Sheet from "../../base/Sheet"
import TikTokVideo from "./TikTokVideo"
import { loginUrl, useResumeAction } from "../../../utils/authRedirect"
import Avatar from "../../base/Avatar"


// ------------------------------------------------------------

export const formatAmount = (amount: number): string => {
    const abs = Math.abs(amount)
    const sign = amount < 0 ? "-" : ""

    const format = (value: number, suffix: string) => {
        const rounded = Math.round(value * 10) / 10
        return `${sign}${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}${suffix}`
    }

    if (abs >= 1_000_000_000) return format(abs / 1_000_000_000, "B")
    if (abs >= 1_000_000) return format(abs / 1_000_000, "M")
    if (abs >= 1_000) return format(abs / 1_000, "k")

    return `${sign}${abs}`
}

const capitalize = (s: string): string =>
    s.length ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s

export const formatLocation = (location: string): string => {
    const parts = location
        .split(",")
        .map(p => p.trim())
        .filter(Boolean)
        .map(capitalize)
        .slice(0, 3)

    if (parts.length === 0) return ""
    if (parts.length === 1) return parts[0]

    const [first, second, ...rest] = parts
    return [`${first} ${second}`, ...rest].join(", ")
}

// Normalises a phone number to international format. A leading 0 becomes +256
// (Uganda), e.g. "0743 914 230" -> "+256743914230".
export const formatPhone = (raw?: string): string => {
    if (!raw) return ""
    const cleaned = raw.replace(/[^\d+]/g, "")
    if (!cleaned) return ""
    if (cleaned.startsWith("+")) return "+" + cleaned.slice(1).replace(/\D/g, "")
    if (cleaned.startsWith("00")) return "+" + cleaned.slice(2)
    if (cleaned.startsWith("0")) return "+256" + cleaned.slice(1)
    if (cleaned.startsWith("256")) return "+" + cleaned
    return cleaned.length <= 9 ? "+256" + cleaned : "+" + cleaned
}

// wa.me wants digits only (no "+"). Without a phone it opens WhatsApp's contact picker.
export const whatsappLink = (phone?: string, text?: string): string => {
    const digits = formatPhone(phone).replace(/\D/g, "")
    const query = text ? `?text=${encodeURIComponent(text)}` : ""
    return `https://wa.me/${digits}${query}`
}
// ------------------------------------------------------------

export type PostType = "rental" | "short-stay" | "residential"
export type PostAssetType = "image" | "video" | "thumb"

export interface PostAssetI {
    url: string
    type: PostAssetType
}

export type Currency = "USD" | "UGX" | "kSH"

export interface CordinatesI {
    lat: number
    lon: number
}

export interface LocationI {
    cordinates: CordinatesI
    name: string
}

export interface PriceI {
    amount: number
    currency: Currency
}

export interface PostI extends BaseI {
    author: UserI
    authorId?: number
    source?: "backend" | "tiktok" | "rentify"
    externalId?: string // set by the backend for rentify posts (their ID is 0)
    type: PostType
    assets: PostAssetI[]
    price: PriceI
    location: LocationI
    favourites?: UserI[]
    bathrooms: number
    bedrooms: number
    toilets: number
    amenities: string[]
    negotiable: boolean
    extras: string[]
    months: number
    units: number
    approved: boolean
    liked?: boolean
    available: boolean
    hideHeader?: boolean

}

export const ValidatePost = (post: Partial<PostI>): string => {
    if (!post.type) {
        return "Post type is required"
    }

    if (!post.assets || post.assets.length === 0) {
        return "At least one asset is required"
    }

    if (!post.price) {
        return "Price is required"
    }

    if (!post.price.amount || post.price.amount <= 0) {
        return "Price amount must be greater than zero"
    }

    if (!post.price.currency) {
        return "Price currency is required"
    }

    if (!post.location) {
        return "Location is required"
    }

    if (!post.location.name) {
        return "Location name is required"
    }

    if (!post.location.cordinates) {
        return "Location coordinates are required"
    }

    if (
        post.location.cordinates.lat === undefined ||
        post.location.cordinates.lon === undefined
    ) {
        return "Invalid location coordinates"
    }

    if (post.bedrooms === undefined || post.bedrooms < 0) {
        return "Invalid number of bedrooms"
    }

    if (post.bathrooms === undefined) {
        return "Invalid number of bathrooms"
    }

    if (post.toilets === undefined) {
        return "Invalid number of toilets"
    }

    if (post.months === undefined || post.months < 0) {
        return "Invalid months value"
    }

    if (post.units === undefined || post.units < 1) {
        return "Units must be at least 1"
    }

    return ""
}

export interface Props extends UserI {
    noActions?: boolean
    actions?: ReactNode
    post?: PostI
    u?: Partial<UserI>
}

const MIN_REAL_DATE = Date.UTC(2015, 0, 1)

const formatPostedTime = (date?: string) => {
    if (!date) return ""
    const timestamp = new Date(date).getTime()
    // missing dates arrive as the zero time (year 1); anything before the app
    // existed is not a real post date, so show nothing rather than "2,027 years ago"
    if (!Number.isFinite(timestamp) || timestamp < MIN_REAL_DATE) return ""

    // a slightly-ahead server/device clock should read as "just now", not "in 2 minutes"
    const seconds = Math.min(0, Math.round((timestamp - Date.now()) / 1000))
    const intervals: [Intl.RelativeTimeFormatUnit, number][] = [
        ["year", 60 * 60 * 24 * 365],
        ["month", 60 * 60 * 24 * 30],
        ["week", 60 * 60 * 24 * 7],
        ["day", 60 * 60 * 24],
        ["hour", 60 * 60],
        ["minute", 60],
    ]
    const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })
    for (const [unit, size] of intervals) {
        if (Math.abs(seconds) >= size) {
            return `posted ${formatter.format(Math.round(seconds / size), unit)}`
        }
    }
    return "posted just now"
}

// initials on a colour from the name when there's no photo (see Avatar)
const UserAvatar = ({ photo, name }: { photo?: string; name?: string }) => (
    <Avatar name={name} photo={photo} className="h-12 w-12" />
)

// ---------------------------------------------------------------------------
// User header — modular, Instagram-style: dark bar, avatar + name/posted time,
// and a single kebab menu that opens a bottom sheet with call/chat actions.
// ---------------------------------------------------------------------------
export const User = ({ noActions, actions, post, ...u }: Props) => {
    u.ID = u.id
    const { user, getUser } = useUserStore()
    const navigate = useNavigate()
    const [showAuthPrompt, setShowAuthPrompt] = useState(false)
    const [showActions, setShowActions] = useState(false)
    const actionsAnchor = useRef<HTMLButtonElement>(null)
    const isAuthenticated = Boolean((user as UserI)?.ID)
    const { setSelectedPost, LoginPrompt } = useAppStore()


    const isRentify = post?.source === "backend" && post.authorId == 0
    const isTikTokUser = u.source === "tiktok" || post?.source === "tiktok"

    useEffect(() => {
        console.log("-----------------------------------------------------")
        console.log(u.id)
        console.log("-----------------------------------------------------")
    }, [u])

    const handleCall = () => {
        setShowActions(false)
        if (!isAuthenticated) {
            LoginPrompt("direct messages")
            return
        }
        if (u?.phone) {
            window.open(`tel:${u.phone}`, "_self")
        } else {
            alert("Phone number is not available for this user.")
        }
    }

    const handleChat = async () => {
        setShowActions(false)
        if (isAuthenticated) {
            setSelectedPost(post)
            navigate(`/chat/${u?.ID || u.ID}`, { state: { user: u } })
        } else {
            // after login, open this chat directly
            LoginPrompt("direct messages", { path: `/chat/${u?.ID}` })
        }
    }

    // Google Maps link: prefer exact coordinates, fall back to the place name
    const mapsUrl = (() => {
        const lat = post?.location?.cordinates?.lat
        const lon = post?.location?.cordinates?.lon
        if (typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0)) {
            return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
        }
        const name = post?.location?.name?.trim()
        return name ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}` : ""
    })()

    // Link to this post's details page in the app (shared by WhatsApp and share).
    // Rentify posts have no details page, so no link.
    const postLink =
        !isRentify && !isRentify && post?.ID !== undefined && post?.ID !== null
            ? `${window.location.origin}/post/${post.source === "tiktok" ? "tiktok/" : ""}${encodeURIComponent(String(post.ID))}`
            : undefined

    const whatsappText = postLink
        ? `Hi, I'm interested in this property: ${postLink}`
        : post?.location?.name?.trim()
            ? `Hi, I'm interested in your property in ${formatLocation(post.location.name)}`
            : undefined

    const handleShare = async () => {
        setShowActions(false)
        if (!postLink) return
        const locationName = post?.location?.name?.trim()
        try {
            if (navigator.share) {
                await navigator.share({
                    title: "My Broker",
                    text: locationName
                        ? `Property in ${formatLocation(locationName)}`
                        : "Check out this property",
                    url: postLink,
                })
                return
            }
            await navigator.clipboard.writeText(postLink)
            alert("Link copied")
        } catch (error) {
            // The person closed the share sheet: nothing to do
            if ((error as Error)?.name === "AbortError") return
            try {
                await navigator.clipboard.writeText(postLink)
                alert("Link copied")
            } catch {
                alert("Couldn't share this post.")
            }
        }
    }

    const handleOpenMap = () => {
        setShowActions(false)
        if (mapsUrl) window.open(mapsUrl, "_blank", "noopener,noreferrer")
    }

    const canShowActions = !noActions && (isTikTokUser || isRentify || getUser()?.ID != u?.ID)

    function handleWhatsApp(): void {
        if (!isAuthenticated) {
            LoginPrompt("direct messages")
            return
        }

        if (u?.phone) {
            window.open(
                whatsappLink(u.phone, whatsappText),
                "_blank",
                "noopener,noreferrer"
            )
        } else {
            alert("Phone number is not available for this user.")
        }
    }

    return (
        <div className={`flex items-center justify-between ${post ? "px-4 md:px-0" : ""} py-3`}>
            <div
                className={`flex items-center gap-3 ${isRentify ? "" : "cursor-pointer"}`}
                onClick={() => {
                    if (isRentify) return // no profile page for rentify
                    navigate(
                        u.source === "tiktok" && u.username
                            ? `/profile/tiktok/${encodeURIComponent(u.username)}`
                            : `/profile/${u?.ID}`
                    )
                }}
            >
                <UserAvatar
                    photo={u.photo}
                    name={u?.name}
                />
                <div className="flex flex-col">
                    <div className="flex items-center gap-1">
                        <p className="font-medium text-text">
                            {TextCropper(u?.name, 23)}
                        </p>
                        {u?.verification == "approved" && <CheckBadgeIcon className="h-6 w-6 text-primary" />}
                        {u?.role == "broker" && <span className="text-sm font-medium text-primary">broker</span>}
                    </div>
                    {post?.CreatedAt && (
                        <span className="text-sm text-text/50">
                            {formatPostedTime(post.CreatedAt)}
                        </span>
                    )}
                </div>
            </div>

            {actions ? (
                actions
            ) : canShowActions ? (
                <button
                    ref={actionsAnchor}
                    onClick={(e) => { e.stopPropagation(); setShowActions((v) => !v) }}
                    aria-label="More actions"
                    className="flex h-10 w-10 cursor-pointer items-center justify-center md:rounded-full md:hover:bg-pale"
                >
                    <EllipsisVerticalIcon className="h-9 w-9" />
                </button>
            ) : null}

            {/* actions sheet */}
            <Sheet open={showActions} onDismiss={() => setShowActions(false)} anchorRef={actionsAnchor}>
                <div className="flex flex-col gap-3 md:gap-0 rounded-3xl p-4 py-6 md:p-0">
                    {!u?.hideContact && (
                        <button
                            onClick={handleCall}
                            className="btn w-full justify-start"
                        >
                            <Lineicons size={28} icon={Telephone1Solid} />
                            <span >Call {u?.name}</span>
                        </button>
                    )}
                    {(u.source !== "tiktok" && !isRentify && getUser().ID != post?.authorId) && (
                        <button
                            onClick={handleChat}
                            className="btn w-full justify-start"
                        >
                            <Lineicons size={28} icon={Message2Outlined} />
                            <span>Message {u?.name}</span>
                        </button>
                    )}
                    {!u?.hideContact && (
                        <button
                            onClick={handleWhatsApp}
                            className="btn w-full justify-start"
                        >
                            <Lineicons size={28} icon={WhatsappOutlined} />
                            <span >chat via whatsapp</span>
                        </button>
                    )}
                    {postLink && (
                        <button
                            onClick={handleShare}
                            className="btn w-full justify-start"
                        >
                            <ShareIcon aria-hidden="true" className="h-7 w-7" />
                            <span>share this property</span>
                        </button>
                    )}
                    {mapsUrl && (
                        <button
                            onClick={handleOpenMap}
                            className="btn w-full justify-start"
                        >
                            <Lineicons size={28} icon={MapMarker1Solid} />
                            <span>open in google maps</span>
                        </button>
                    )}
                </div>
            </Sheet>

            <Sheet open={showAuthPrompt} onDismiss={() => setShowAuthPrompt(false)}>
                <div className="rounded-3xl bg-paper md:bg-transparent p-4 md:py-8">
                    <p className="text-xl font-semibold">Sign in to continue</p>
                    <p className="mt-2 text-sm text-text/60">Create an account or log in to contact owners, start chats, and save listings.</p>
                    <div className="mt-6 flex gap-3">
                        <button onClick={() => { setShowAuthPrompt(false); navigate(loginUrl()) }} className="btn flex-1 rounded-full bg-primary text-white">Log in</button>
                        <button onClick={() => setShowAuthPrompt(false)} className="btn flex-1 rounded-full bg-pale">Cancel</button>
                    </div>
                </div>
            </Sheet>
        </div>
    )
}

export const NativeLazyImage = ({ src, placeholderSrc, alt }: { src: string; placeholderSrc?: string; alt: string }) => {
    const [highResLoaded, setHighResLoaded] = useState(false);

    return (
        <div className="absolute inset-0 w-full h-full bg-pale overflow-hidden">
            {/* 1. Low-res blurred preview background layer */}
            {placeholderSrc && !highResLoaded && (
                <img
                    src={placeholderSrc}
                    className="absolute inset-0 w-full h-full object-cover scale-105 blur-xl transition-opacity duration-300 pointer-events-none"
                    alt=""
                />
            )}

            {/* 2. High-res target layer */}
            <img
                src={src}
                alt={alt}
                loading="lazy"
                onLoad={() => setHighResLoaded(true)}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ease-in-out ${highResLoaded ? "opacity-100" : "opacity-0"
                    }`}
            />
        </div>
    );
};

// ---------------------------------------------------------------------------
// AutoPlayVideo — Automatically plays when in view and pauses when out of view
// ---------------------------------------------------------------------------
const AutoPlayVideo = ({ src, poster }: { src: string; poster?: string }) => {
    const videoRef = useRef<HTMLVideoElement>(null)

    useEffect(() => {
        const el = videoRef.current
        if (!el) return
        // React's `muted` prop isn't always applied before play() is called;
        // set it on the element so autoplay can never start with sound.
        el.muted = true
        el.defaultMuted = true

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.play().catch(() => {
                        // Prevented/handled autoplay policy errors
                    })
                } else {
                    el.pause()
                }
            },
            { threshold: 0.5 } // Triggers when 50% of the video is visible
        )

        observer.observe(el)
        return () => {
            observer.disconnect()
        }
    }, [])

    return (
        <video
            ref={videoRef}
            src={src}
            poster={poster}
            controls
            muted
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full object-cover"
        />
    )
}

// ---------------------------------------------------------------------------
// Post — modular IG-style card:
//   1. dark header bar (User)
//   2. clean full-bleed media carousel with dot pagination
//   3. dark details panel below the media (location, price, stats)
// ---------------------------------------------------------------------------

export interface postProps extends PostI {
    hideAvailability?: boolean
}

const Post = ({ hideAvailability, ...p }: postProps) => {
    const [liked, setLiked] = useState(false)
    const [showAuthPrompt, setShowAuthPrompt] = useState(false)
    const [activeIndex, setActiveIndex] = useState(0)
    const { user, getUser } = useUserStore()
    const navigate = useNavigate()
    const isAuthenticated = Boolean((user as UserI)?.ID)
    const { setFavouritesCount, favouritesCount, LoginPrompt } = useAppStore()
    const currentUserId = getUser()?.ID
    if (p.source == "tiktok") {
        p.author.role = "broker"
        p.author.verification = "approved"
    }
    const isRentify = p.source === "rentify" || p?.authorId == 0
    const isExternal = p.source === "tiktok" || isRentify
    const isOwner =
        !isExternal &&
        currentUserId !== undefined &&
        currentUserId === p.authorId
    const showAvailability = isOwner && !hideAvailability
    const scrollRef = useRef<HTMLDivElement>(null)

    const mediaAssets = useMemo(
        () => p.assets?.filter(item => item.type === "image" || item.type === "video") || [],
        [p.assets]
    )

    useEffect(() => {
        setLiked(Boolean(p?.favourites?.some(f => f?.ID == (user as UserI)?.ID)))
    }, [p?.favourites])

    const handleScroll = () => {
        const el = scrollRef.current
        if (!el || el.clientWidth === 0) return
        const index = Math.round(el.scrollLeft / el.clientWidth)
        setActiveIndex(index)
    }

    // Back from login with a pending like for this post: the feed may be a
    // cached guest copy, so check the server list first and never un-like.
    useResumeAction(`favourite:${p.ID}`, async () => {
        try {
            const res = await ApiGet<PostI[]>("me/favourites")
            if (res?.data?.some(f => f?.ID == p.ID)) {
                setLiked(true)
                return
            }
            setLiked(true)
            setFavouritesCount(favouritesCount + 1)
            await ApiGet<unknown>(`posts/${p.ID}/favourite`)
        } catch (error) {
            setLiked(false)
            console.error("Failed to finish favourite after login:", error)
        }
    }, isAuthenticated && !isExternal)

    // desktop carousel arrows: step one slide at a time
    const scrollToSlide = (e: React.MouseEvent, direction: 1 | -1) => {
        e.stopPropagation()
        const el = scrollRef.current
        if (!el) return
        el.scrollTo({ left: (activeIndex + direction) * el.clientWidth, behavior: "smooth" })
    }

    const handleLike = async (e: React.MouseEvent) => {
        e.stopPropagation()

        if (isExternal) {
            return
        }
        if (!isAuthenticated) {
            // after login, come back here and finish the like
            LoginPrompt("favourites", { action: `favourite:${p.ID}` })
            return
        }

        const previousLikedState = liked
        if (previousLikedState) {
            setFavouritesCount(favouritesCount - 1)
        } else {
            setFavouritesCount(favouritesCount + 1)
        }
        setLiked(!previousLikedState)

        try {
            await ApiGet<any>(`posts/${p.ID}/favourite`)
        } catch (error) {
            setLiked(previousLikedState)
            console.error("Failed to toggle favourite on server:", error)
        }
    }

    // TikTok and Rentify posts have no details page
    const handleClick = () => {
        if (isExternal) return
        navigate(
            `/post/${p?.ID}`
        )
    }

    return (
        <div className="flex flex-col overflow-hidden">
            {/* user */}
            {!p?.hideHeader && <User post={p} {...p.author} />}

            {/* media */}
            <div className="group relative">
                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    onClick={handleClick}
                    className="flex h-[30vh] md:h-auto md:aspect-[4/3] w-full snap-x snap-mandatory overflow-x-auto scrollbar-hide"
                >
                    {mediaAssets.map((item, index) => {
                        const originalIndex = p.assets.findIndex(a => a.url === item.url)
                        const nextAsset = p.assets[originalIndex + 1]
                        const thumbnailSrc = nextAsset && nextAsset.type === "thumb" ? nextAsset.url : undefined

                        return (
                            <div
                                key={index}
                                className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-pale"
                            >
                                {item.type === "image" ? (
                                    <NativeLazyImage
                                        alt={p.location?.name || ""}
                                        src={item.url}
                                        placeholderSrc={thumbnailSrc}
                                    />
                                ) : (
                                    p.source === "tiktok" ? (
                                        <TikTokVideo url={item.url} poster={thumbnailSrc} />
                                    ) : (
                                        <AutoPlayVideo src={item.url} poster={thumbnailSrc} />
                                    )
                                )}
                            </div>
                        )
                    })}
                </div>

                {/* type chip */}
                {p.source !== "tiktok" && (
                    <span className="absolute left-4 top-4 flex h-max items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-dark">
                        {p?.type || "residential"}
                    </span>
                )}

                {/* like button (only for our own posts) */}
                {!isExternal && (
                    <button
                        onClick={handleLike}
                        className="absolute right-4 top-4 rounded-2xl bg-black/30 p-4 text-white transition-transform active:scale-95"
                    >
                        <Lineicons icon={liked ? HeartSolid : HeartOutlined} />
                    </button>
                )}

                {/* prev / next (desktop: no swipe, so show arrows on hover) */}
                {mediaAssets.length > 1 && (
                    <>
                        {activeIndex > 0 && (
                            <button
                                type="button"
                                aria-label="Previous photo"
                                onClick={(e) => scrollToSlide(e, -1)}
                                className="absolute left-3 top-1/2 z-[4] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md opacity-0 transition duration-200 hover:scale-105 hover:bg-white group-hover:opacity-100 focus-visible:opacity-100 md:flex"
                            >
                                <ChevronLeftIcon className="h-5 w-5" />
                            </button>
                        )}
                        {activeIndex < mediaAssets.length - 1 && (
                            <button
                                type="button"
                                aria-label="Next photo"
                                onClick={(e) => scrollToSlide(e, 1)}
                                className="absolute right-3 top-1/2 z-[4] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md opacity-0 transition duration-200 hover:scale-105 hover:bg-white group-hover:opacity-100 focus-visible:opacity-100 md:flex"
                            >
                                <ChevronRightIcon className="h-5 w-5" />
                            </button>
                        )}
                    </>
                )}

                {/* pagination dots */}
                {mediaAssets.length > 1 && (
                    <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-1.5">
                        {mediaAssets.map((_, index) => (
                            <span
                                key={index}
                                data-round
                                className={`h-1.5 rounded-full transition-all ${index === activeIndex ? "w-4 bg-white" : "w-1.5 bg-white/50"
                                    }`}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* details */}
            <div
                onClick={handleClick}
                className={`flex flex-col gap-2 px-4 md:px-0 py-4 ${isExternal ? "" : "cursor-pointer"}`}
            >
                {p.location?.name?.trim() && (
                    <div className="text-text/60">
                        Located <span className=" text-text">{TextCropper(formatLocation(p.location.name), 60)}</span>
                    </div>
                )}

                {(p.price?.amount > 0 || showAvailability) && (
                    <div className="flex flex-wrap items-center gap-2">
                        {p.price?.amount > 0 && (
                            <>
                                <h2 className="">
                                    {p.price.currency} {formatAmount(p.price.amount)}
                                </h2>
                                <span className="text-text/60">/month</span>
                                <Activity mode={p.negotiable ? "visible" : "hidden"}>
                                    <span className="rounded-full bg-primary text-white px-2 py-1 text-xs ">
                                        negotiable
                                    </span>
                                </Activity>
                            </>
                        )}
                        {showAvailability && (
                            <div className={`${p?.available ? "bg-success" : "bg-danger"} w-max rounded-full px-2 py-1 text-xs font-medium text-white`}>
                                {p?.available == false && "un"}available
                            </div>
                        )}
                    </div>
                )}

                {(p.bedrooms > 0 || p.toilets > 0 || p.bathrooms > 0) && (
                    <div className="flex flex-wrap gap-4 text-text/50">
                        {p.bedrooms > 0 && (
                            <span className="flex items-center gap-1.5">
                                <Bed size={20} weight="fill" />
                                {p.bedrooms} bedroom{p.bedrooms !== 1 && "s"}
                            </span>
                        )}
                        {p.toilets > 0 && (
                            <span className="flex items-center gap-1.5">
                                <Toilet size={20} weight="fill" />
                                {p.toilets} toilet{p.toilets !== 1 && "s"}
                            </span>
                        )}
                        {p.bathrooms > 0 && (
                            <span className="flex items-center gap-1.5">
                                <Bathtub size={20} weight="fill" />
                                {p.bathrooms} bathroom{p.bathrooms !== 1 && "s"}
                            </span>
                        )}
                    </div>
                )}
            </div>

            <Modal hideClose position="bottom" open={showAuthPrompt} onClose={() => setShowAuthPrompt(false)}>
                <div className="rounded-3xl bg-paper md:bg-transparent p-4 md:py-8">
                    <p className="text-xl font-semibold">Sign in to continue</p>
                    <p className="mt-2 text-sm text-text/60">Create an account or log in to like posts and use the full experience.</p>
                    <div className="mt-6 flex gap-3">
                        <button onClick={() => { setShowAuthPrompt(false); navigate(loginUrl()) }} className="btn flex-1 rounded-full bg-primary text-white">Log in</button>
                        <button onClick={() => setShowAuthPrompt(false)} className="btn flex-1 rounded-full bg-pale">Cancel</button>
                    </div>
                </div>
            </Modal>
        </div>
    )
}

export default Post