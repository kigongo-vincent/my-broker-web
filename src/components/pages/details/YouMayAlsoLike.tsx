import { useEffect, useRef } from "react"
import Post, { PostI } from "../tabs/Post"
import { useSimilarPosts } from "../../../hooks/posts"
import { ListStackSkeleton } from "../../base/PageSkeleton"

/*
 * "You may also like": listings similar to `basePost`, paginated.
 * Loads the next page when the end of the list scrolls into view (inside
 * whatever element scrolls), with a "Show more" button as a fallback.
 */

interface Props {
    basePost?: Partial<PostI>
    /** posts already on screen (e.g. search results) */
    exclude?: Partial<PostI>[]
    title?: string
    caption?: string
    className?: string
}

// nearest scrolling ancestor; null means the window
const getScrollParent = (node: HTMLElement): HTMLElement | null => {
    let el = node.parentElement
    while (el) {
        const { overflowY } = getComputedStyle(el)
        if (overflowY === "auto" || overflowY === "scroll") return el
        el = el.parentElement
    }
    return null
}

const YouMayAlsoLike = ({
    basePost,
    exclude,
    title = "You may also like",
    caption = "Similar places by type, price and area",
    className = "",
}: Props) => {
    const { posts, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } =
        useSimilarPosts(basePost, { exclude, enabled: Boolean(basePost) })

    const sentinelRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const node = sentinelRef.current
        if (!node || !hasNextPage) return
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !isFetchingNextPage) fetchNextPage()
            },
            { root: getScrollParent(node), rootMargin: "0px 0px 600px 0px" }
        )
        observer.observe(node)
        return () => observer.disconnect()
    }, [hasNextPage, isFetchingNextPage, fetchNextPage, posts.length])

    // nothing worth showing: stay out of the way
    if (!basePost || isError || (!isLoading && posts.length === 0)) return null

    return (
        <section className={`flex flex-col gap-4 ${className}`}>
            <div className="px-4 md:px-0">
                <h2 className="text-xl font-semibold">{title}</h2>
                {caption && <p className="mt-1 text-sm text-text/60">{caption}</p>}
            </div>

            {isLoading ? (
                <ListStackSkeleton rows={3} className="space-y-5 post-grid md:!px-0" />
            ) : (
                <div className="flex flex-col gap-2 post-grid md:!px-0">
                    {posts.map((p) => (
                        <div key={`${p.source ?? "backend"}-${p.ID}`}>
                            <Post {...(p as PostI)} hideAvailability />
                        </div>
                    ))}
                </div>
            )}

            <div ref={sentinelRef} className="h-1 w-full" />
            {hasNextPage && (
                <div className="flex justify-center pb-4">
                    <button
                        onClick={() => fetchNextPage()}
                        disabled={isFetchingNextPage}
                        className="btn rounded-full bg-pale px-6 text-text disabled:opacity-60"
                    >
                        {isFetchingNextPage ? "Loading more..." : "Show more"}
                    </button>
                </div>
            )}
        </section>
    )
}

export default YouMayAlsoLike
