import { ReactNode, useState } from "react"
import { useLocation, useNavigate } from "react-router"
import Lineicons from "@lineiconshq/react-lineicons"
import { ChatBubble2Solid, MapMarker1Solid, Telephone1Solid, WhatsappOutlined } from "@lineiconshq/free-icons"
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, ExclamationTriangleIcon, PhoneIcon } from "@heroicons/react/20/solid"
import { Bed, Bathtub, Toilet } from "@phosphor-icons/react"
import { LazyLoadImage } from "react-lazy-load-image-component"
import { ColorScheme } from "@vis.gl/react-google-maps"
import { formatAmount, formatLocation, formatPhone, PostI, User } from "../tabs/Post"
import TikTokVideo from "../tabs/TikTokVideo"
import MapComponent from "../upload/Map"
import Sheet from "../../base/Sheet"
import DesktopHeaderActions from "../../base/DesktopHeaderActions"
import YouMayAlsoLike from "./YouMayAlsoLike"
import { UserI } from "../../../store/auth"
import { useAppStore } from "../../../store/app"
import { CategoryI } from "../../../pages/tabs/user/Upload"

/*
 * Desktop layout for a single listing: a 50/50 split with the media on the
 * left (sticky while you read) and everything about the place on the right
 * (title, price + contact first, then details and the map). Media is never
 * full width. "You may also like" runs full width underneath.
 * The mobile layout lives in PostDetails.tsx and is unchanged.
 */

export interface MediaPair {
    full: { url: string; type: string }
    thumb?: { url: string; type: string }
}

export interface Props {
    post: PostI
    media: MediaPair[]
    amenities?: CategoryI[]
    isOwner: boolean
    isAuthenticated: boolean
    theme: string
    ownerActions: ReactNode
    tikTokWhatsAppHref: string
    tikTokContactDisabled: boolean
    onContactOwner: () => void
    onOpenImage: (url: string) => void
}

const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1)
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

// Map link for "get directions": exact coordinates when known, else the place name
const directionsUrl = (post: PostI) => {
    const lat = post.location?.cordinates?.lat
    const lon = post.location?.cordinates?.lon
    if (typeof lat === "number" && typeof lon === "number" && !(lat === 0 && lon === 0)) {
        return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`
    }
    const name = post.location?.name?.trim()
    return name ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}` : ""
}

/* ---------------------------------------------------------------- media */

const Media = ({ item, rich, tiktok, onClick }: { item: MediaPair; rich?: boolean; tiktok?: boolean; onClick?: () => void }) => {
    const { full, thumb } = item

    if (full.type === "image") {
        return (
            <LazyLoadImage
                onClick={onClick}
                src={full.url}
                placeholderSrc={thumb?.url}
                effect="blur"
                wrapperClassName="!block h-full w-full"
                className="h-full w-full cursor-pointer object-cover transition duration-300 hover:brightness-90"
                alt=""
            />
        )
    }

    // only the main tile plays video; small tiles just show the poster
    if (rich) {
        return tiktok
            ? <TikTokVideo url={full.url} poster={thumb?.url} />
            : <video src={full.url} poster={thumb?.url} controls preload="none" playsInline className="h-full w-full object-cover" />
    }

    return thumb?.url
        ? <img src={thumb.url} onClick={onClick} className="h-full w-full cursor-pointer object-cover hover:brightness-90" alt="" />
        : <video src={full.url} muted preload="metadata" onClick={onClick} className="h-full w-full cursor-pointer object-cover" />
}

const arrowClass = "absolute top-1/2 z-[4] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md opacity-0 transition duration-200 hover:scale-105 hover:bg-white group-hover:opacity-100 focus-visible:opacity-100"

const MAX_THUMBS = 5

/* Main photo / video with arrows + a thumbnail strip underneath */
const MediaPanel = ({ media, tiktok, onShowAll, onOpenImage }: {
    media: MediaPair[]
    tiktok?: boolean
    onShowAll: () => void
    onOpenImage: (url: string) => void
}) => {
    const [index, setIndex] = useState(0)

    if (!media.length) return <div className="aspect-[4/3] rounded-2xl bg-pale" />

    const active = Math.min(index, media.length - 1)
    const current = media[active]
    const go = (step: number) => setIndex((active + step + media.length) % media.length)
    const thumbs = media.slice(0, MAX_THUMBS)

    return (
        <div className="flex flex-col gap-3">
            <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-pale">
                <Media
                    key={active}
                    item={current}
                    rich
                    tiktok={tiktok}
                    onClick={current.full.type === "image" ? () => onOpenImage(current.full.url) : undefined}
                />

                {media.length > 1 && (
                    <>
                        <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={`${arrowClass} left-4`}>
                            <ChevronLeftIcon className="h-5 w-5" />
                        </button>
                        <button type="button" aria-label="Next photo" onClick={() => go(1)} className={`${arrowClass} right-4`}>
                            <ChevronRightIcon className="h-5 w-5" />
                        </button>
                        <span className="pointer-events-none absolute bottom-4 right-4 z-[4] rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
                            {active + 1} / {media.length}
                        </span>
                    </>
                )}
            </div>

            {media.length > 1 && (
                <div className="grid grid-cols-5 gap-2">
                    {thumbs.map((m, i) => {
                        const more = i === MAX_THUMBS - 1 && media.length > MAX_THUMBS
                        return (
                            <button
                                key={i}
                                type="button"
                                aria-label={more ? `Show all ${media.length} photos` : `Photo ${i + 1}`}
                                onClick={() => (more ? onShowAll() : setIndex(i))}
                                className={`relative aspect-square overflow-hidden rounded-lg bg-pale transition ${i === active && !more ? "outline-2 outline-offset-2 outline-primary" : "opacity-75 hover:opacity-100"}`}
                            >
                                <Media item={m} />
                                {more && (
                                    <span className="absolute inset-0 flex items-center justify-center bg-black/55 font-medium text-white">
                                        +{media.length - (MAX_THUMBS - 1)}
                                    </span>
                                )}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

/* ---------------------------------------------------------------- page */

const Section = ({ title, caption, children }: { title?: string; caption?: string; children: ReactNode }) => (
    <section className="border-t border-text/10 py-6 first:border-t-0 first:pt-0">
        {title && <h2 className="text-xl font-semibold">{title}</h2>}
        {caption && <p className="mt-1 text-text/50">{caption}</p>}
        <div className={title ? "mt-6" : ""}>{children}</div>
    </section>
)

const PostDetailsDesktop = ({
    post, media, amenities, isOwner, isAuthenticated, theme, ownerActions,
    tikTokWhatsAppHref, tikTokContactDisabled, onContactOwner, onOpenImage,
}: Props) => {
    const navigate = useNavigate()
    const location = useLocation()
    const { LoginPrompt } = useAppStore()
    const [showAll, setShowAll] = useState(false)

    const place = formatLocation(post.location?.name || "")
    const area = place.split(",")[0]
    const title = `${capitalize(post.type || "residential")}${area ? ` in ${area}` : ""}`
    const price = Number(post.price?.amount)
    const directions = directionsUrl(post)
    const isTikTok = post.source === "tiktok"

    const specs = [
        Number(post.bedrooms) > 0 && { icon: <Bed size={22} weight="fill" />, label: plural(post.bedrooms, "bedroom") },
        Number(post.bathrooms) > 0 && { icon: <Bathtub size={22} weight="fill" />, label: plural(post.bathrooms, "bathroom") },
        Number(post.toilets) > 0 && { icon: <Toilet size={22} weight="fill" />, label: plural(post.toilets, "toilet") },
    ].filter(Boolean) as { icon: ReactNode; label: string }[]

    const goBack = () => (location.key === "default" ? navigate("/", { replace: true }) : navigate(-1))

    const chat = () => (isAuthenticated ? navigate("/chat/" + post.authorId) : LoginPrompt("messages", { path: "/chat/" + post.authorId }))

    return (
        <div className="h-dvh overflow-y-auto overscroll-contain">
            {/* same header as Home: full width, shared height, divider, frosted */}
            <header className="sticky top-0 z-20 flex h-[var(--header-h)] items-center justify-between border-b border-text/10 bg-paper/70 px-8 backdrop-blur-xl backdrop-saturate-150">
                <button onClick={goBack} className="-ml-3 flex items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-pale">
                    <ArrowLeftIcon className="h-5 w-5" />
                    Back
                </button>
                <DesktopHeaderActions />
            </header>

            {/* full width like Home (no centred cap) */}
            <div className="px-8 pb-12 pt-8">

                {/* 50/50: media (sticky) | details */}
                <div className="grid grid-cols-2 items-start gap-6 xl:gap-10">
                    <div className="sticky top-[calc(var(--header-h)+2rem)]">
                        <MediaPanel media={media} tiktok={isTikTok} onShowAll={() => setShowAll(true)} onOpenImage={onOpenImage} />
                    </div>

                    <div className="min-w-0">
                        {/* title */}
                        <div className="mb-6">
                            <h1 className="text-3xl font-semibold">{title}</h1>
                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-text/60">
                                {place && (
                                    <span className="flex items-center gap-1.5">
                                        <Lineicons icon={MapMarker1Solid} className="h-4 w-4" />
                                        {place}
                                    </span>
                                )}
                                {post.available !== undefined && (
                                    <>
                                        <span aria-hidden>·</span>
                                        <span className={post.available ? "text-success" : "text-danger"}>
                                            {post.available ? "Available" : "Unavailable"}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* price + contact, first thing after the title */}
                        <div className="mb-10 flex flex-col gap-5 rounded-2xl bg-pale p-6">
                            {price > 0 && (
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                    <span className="text-2xl font-semibold">{post.price.currency} {formatAmount(price)}</span>
                                    <span className="text-text/60">/ month</span>
                                    {post.negotiable && (
                                        <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs text-primary">negotiable</span>
                                    )}
                                </div>
                            )}

                        {/* actions */}
                        {isTikTok ? (
                            <div className="flex flex-col gap-3">
                                <button
                                    disabled={!tikTokWhatsAppHref}
                                    onClick={() => tikTokWhatsAppHref && window.open(tikTokWhatsAppHref, "_blank", "noopener,noreferrer")}
                                    className="btn w-full rounded-full bg-success text-white"
                                >
                                    <Lineicons icon={WhatsappOutlined} />
                                    Contact via WhatsApp
                                </button>
                                <button
                                    disabled={tikTokContactDisabled}
                                    onClick={() => isAuthenticated
                                        ? post.author?.phone && window.open(`tel:${formatPhone(post.author.phone)}`, "_self")
                                        : LoginPrompt("messages")}
                                    className="btn w-full rounded-full bg-paper"
                                >
                                    <Lineicons icon={Telephone1Solid} />
                                    Call
                                </button>
                            </div>
                        ) : isOwner ? (
                            ownerActions
                        ) : (
                            <div className="flex flex-col gap-3">
                                <button onClick={chat} className="btn w-full rounded-full bg-primary text-white">
                                    <Lineicons icon={ChatBubble2Solid} />
                                    Chat in app
                                </button>
                                {post.author?.hideContact === false && (
                                    <button onClick={onContactOwner} className="btn w-full rounded-full bg-paper">
                                        <PhoneIcon className="h-5 w-5" />
                                        Contact owner
                                    </button>
                                )}
                            </div>
                        )}

                        </div>

                        {/* summary: rooms at a glance */}
                        {(specs.length > 0 || Number(post.units) > 0) && (
                            <Section>
                                {specs.length > 0 && (
                                    <div className="flex flex-wrap gap-x-6 gap-y-3 text-lg">
                                        {specs.map((s) => (
                                            <span key={s.label} className="flex items-center gap-3">
                                                <span className="text-text/60">{s.icon}</span>
                                                {s.label}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {Number(post.units) > 0 && (
                                    <p className={`text-text/60 ${specs.length ? "mt-3" : ""}`}>
                                        {plural(post.units, "unit")} available
                                    </p>
                                )}
                            </Section>
                        )}

                        <Section>
                            <p className="mb-2 text-sm text-text/50">Listed by</p>
                            <User {...post.author as UserI} noActions />
                        </Section>

                        {Number(post.months) > 0 && (
                            <Section title="Good to know">
                                <p className="flex items-center gap-3 rounded-xl bg-yellow-600/5 px-5 py-4 text-yellow-600">
                                    <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
                                    {plural(post.months, "month")} rent needed upfront
                                </p>
                            </Section>
                        )}

                        {Boolean(amenities?.length) && (
                            <Section title="What this place offers" caption="Included in your monthly rent">
                                <div className="grid grid-cols-2 gap-x-6 gap-y-5">
                                    {amenities?.map((a) => (
                                        <div key={a.label} className="flex items-center gap-4">
                                            {a.icon
                                                ? <img src={a.icon} className="h-8 w-8 object-contain" alt="" />
                                                : <span className="h-8 w-8" />}
                                            <span className="capitalize">{a.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                        )}

                        {Boolean(post.extras?.length) && (
                            <Section title="Extras">
                                <div className="flex flex-wrap gap-2">
                                    {post.extras.map((e) => (
                                        <span key={e} className="rounded-full bg-pale px-4 py-1.5 text-sm">{e}</span>
                                    ))}
                                </div>
                            </Section>
                        )}

                        <Section title="Where you'll be" caption={place || undefined}>
                            <div className="h-96 overflow-hidden rounded-2xl bg-pale">
                                <MapComponent
                                    provider="leaflet"
                                    defaultCenter={{ lat: post.location?.cordinates?.lat || 0.3476, lng: post.location?.cordinates?.lon || 32.5825 }}
                                    theme={theme?.toUpperCase() as ColorScheme}
                                />
                            </div>
                            {directions && (
                                <a href={directions} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block font-medium underline underline-offset-4">
                                    Get directions
                                </a>
                            )}
                        </Section>

                    </div>
                </div>

                <YouMayAlsoLike basePost={post} className="mt-10 border-t border-text/10 pt-8" />
            </div>

            {/* all photos */}
            <Sheet open={showAll} onDismiss={() => setShowAll(false)} size="lg">
                <div className="grid grid-cols-2 gap-3 pb-4 pt-16">
                    {media.map((m, i) => (
                        <div key={i} className="aspect-[4/3] overflow-hidden rounded-xl bg-pale">
                            {m.full.type === "image"
                                ? <img src={m.full.url} onClick={() => onOpenImage(m.full.url)} className="h-full w-full cursor-zoom-in object-cover" alt="" />
                                : <Media item={m} rich tiktok={isTikTok} />}
                        </div>
                    ))}
                </div>
            </Sheet>
        </div>
    )
}

export default PostDetailsDesktop

/* Loading state with the same frame as the loaded page */
export const PostDetailsDesktopSkeleton = () => (
    <div className="h-dvh overflow-hidden">
        <div className="flex h-[var(--header-h)] items-center border-b border-text/10 px-8">
            <div className="h-9 w-24 animate-pulse rounded-full bg-text/10" />
        </div>
        <div className="grid grid-cols-2 items-start gap-6 px-8 pt-8 xl:gap-10">
            <div className="flex flex-col gap-3">
                <div className="aspect-[4/3] animate-pulse rounded-2xl bg-text/10" />
                <div className="grid grid-cols-5 gap-2">
                    {[0, 1, 2, 3, 4].map((i) => <div key={i} className="aspect-square animate-pulse rounded-lg bg-text/10" />)}
                </div>
            </div>
            <div className="flex flex-col gap-4">
                <div className="h-9 w-3/4 animate-pulse rounded-full bg-text/10" />
                <div className="h-4 w-1/3 animate-pulse rounded-full bg-text/10" />
                <div className="mt-4 h-40 animate-pulse rounded-2xl bg-text/10" />
                <div className="mt-6 h-5 w-1/2 animate-pulse rounded-full bg-text/10" />
                <div className="h-5 w-2/5 animate-pulse rounded-full bg-text/10" />
            </div>
        </div>
    </div>
)
