import { useCallback, useEffect, useMemo, useRef } from "react"
import { useParams } from "react-router"
import Post, { PostI } from "../../../components/pages/tabs/Post"
import { useInfinitePosts } from "../../../hooks/posts"
import { ListStackSkeleton } from "../../../components/base/PageSkeleton"
import Header from "../../../components/pages/tabs/Header"
import YouMayAlsoLike from "../../../components/pages/details/YouMayAlsoLike"
import FilterSidebar from "../../../components/pages/tabs/home/FilterSidebar"

const LIMIT = 3
const PREFETCH_THRESHOLD = 3

const Search = () => {
    const { query = "" } = useParams()

    const {
        data,
        isLoading,
        isFetchingNextPage,
        isError,
        error,
        fetchNextPage,
        hasNextPage,
        refetch,
    } = useInfinitePosts({ limit: LIMIT, search: query })
    console.log(error)

    const posts = useMemo(
        () => (data?.pages.flatMap((page) => page.data) as Partial<PostI>[]) ?? [],
        [data]
    )

    const totalMatches = data?.pages?.[0]?.pagination?.total ?? posts.length

    const sentinelRef = useRef<HTMLDivElement | null>(null)

    const handleIntersect = useCallback(
        (entries: IntersectionObserverEntry[]) => {
            const [entry] = entries
            if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
                fetchNextPage()
            }
        },
        [fetchNextPage, hasNextPage, isFetchingNextPage]
    )

    useEffect(() => {
        const node = sentinelRef.current
        if (!node) return

        const observer = new IntersectionObserver(handleIntersect, {
            root: null,
            rootMargin: "200px",
            threshold: 0,
        })

        observer.observe(node)
        return () => observer.disconnect()
    }, [handleIntersect, posts.length])

    const sentinelIndex = Math.max(posts.length - PREFETCH_THRESHOLD, 0)

    return (
        <div className="overflow-auto h-screen ">
            <Header back title="search" caption={isLoading ? "Searching..." : `${totalMatches} match${totalMatches === 1 ? "" : "es"} found`} />
            <div className="px-4 md:px-8">
                <br />
                <p>Search results for <b className="text-primary">"{query}"</b></p>
            </div>

            {/* desktop: filters in a sidebar beside the results */}
            <div className="md:flex md:items-start">
            <FilterSidebar />
            <div className="min-w-0 flex-1 w-full h-full">
                {/* <FlexRender
                    row
                    className="flex-row my-4 gap-2"
                    items={tabs}
                    render={(item, index) => (
                        <div
                            onClick={() => setSelectedTab(item)}
                            className={`px-5 py-3 cursor-pointer flex-1 text-center ${selectedTab === item ? "border-b-2 border-primary text-primary" : ""}`}
                            key={index}>
                            {item}
                        </div>
                    )}
                /> */}
                <br />

                {isLoading ? (
                    <div className="py-4">
                        <ListStackSkeleton rows={3} className="space-y-5 post-grid" />
                    </div>
                ) : isError ? (
                    <div className="p-4 text-center text-red-500">
                        Failed to load results: {(error as Error)?.message}
                        <button className="block mx-auto mt-2 underline" onClick={() => refetch()}>
                            Retry
                        </button>
                    </div>
                ) : posts.length === 0 ? (
                    <div className="p-4 text-center">No matches found for "{query}".</div>
                ) : (
                    <>
                        <div className="flex flex-col gap-6 post-grid">
                            {posts.map((item, index) => (
                                <div key={(item as any).ID || index}>
                                    <Post {...(item as PostI)} />
                                    {index === sentinelIndex && (
                                        <div ref={sentinelRef} className="h-1 w-full" />
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center justify-center py-6">
                            {isFetchingNextPage ? (
                                <span className="text-sm text-gray-400 animate-pulse">
                                    Loading more results...
                                </span>
                            ) : !hasNextPage ? (
                                <span className="text-sm text-gray-400">
                                    You've reached the end.
                                </span>
                            ) : null}
                        </div>
                    </>
                )}

                {/* once the results run out (or there were none), keep going
                    with listings like the top result */}
                {!isLoading && !isError && (posts.length === 0 || !hasNextPage) && (
                    <YouMayAlsoLike
                        basePost={posts[0] ?? {}}
                        exclude={posts}
                        caption={posts.length ? "More places like your top result" : "Popular places you might like instead"}
                        className="mt-4 md:px-8"
                    />
                )}
            </div>
            </div>

        </div>
    )
}

export default Search