import { HTMLAttributes } from "react"

export interface LProps extends HTMLAttributes<HTMLDivElement> {
    rows: number
}

export const ListStackSkeleton = ({ className, rows = 3 }: LProps) => {


    return (
        <div className={`space-y-6 ${className ?? ""}`}>
            {Array.from({ length: rows }).map((_, index) => (
                // same shape as a Post card so nothing jumps when content arrives
                <div key={index} className="flex flex-col">
                    <div className="flex items-center gap-3 px-4 py-3 md:px-0">
                        <div data-avatar className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-text/10" />
                        <div className="flex-1 space-y-2">
                            <div className="h-4 w-2/5 animate-pulse rounded-full bg-text/10" />
                            <div className="h-3 w-1/4 animate-pulse rounded-full bg-text/10" />
                        </div>
                    </div>
                    <div className="h-[30vh] animate-pulse bg-text/10 md:h-auto md:aspect-[4/3]" />
                    <div className="flex flex-col gap-2.5 px-4 py-4 md:px-0">
                        <div className="h-4 w-3/5 animate-pulse rounded-full bg-text/10" />
                        <div className="h-4 w-1/3 animate-pulse rounded-full bg-text/10" />
                        <div className="h-3 w-1/2 animate-pulse rounded-full bg-text/10" />
                    </div>
                </div>
            ))}
        </div>
    )
}


export const BadgeSkeleton = () => {
    return <div className="flex items-center mt-3 gap-2">

        {/* image  */}
        <div className="h-30 w-40 bg-text/10 animate-pulse rounded-xl">

        </div>
        {/* details  */}
        <div className="flex flex-col gap-2  flex-1">

            <div className="h-4 rounded-full w-[80%] bg-text/10 animate-pulse"></div>
            <div className="h-5 rounded-xl w-full bg-text/10 animate-pulse"></div>
            <div className="h-5 rounded-xl w-[60%] bg-text/10 animate-pulse"></div>
            <div className="h-3 rounded-full w-[40%] bg-text/10 animate-pulse"></div>

        </div>


    </div>
}


export const ProfileSkeleton = () => {
    return <div className="flex flex-col gap-4">

        {/* header  */}
        <div className="flex w-full flex-col items-center gap-3">
            <br />
            <div className="h-5 rounded-3xl w-[70%] animate-pulse bg-text/10"></div>
            <div className="h-5 rounded-3xl w-[40%] animate-pulse bg-text/10"></div>
        </div>

        {/* list: same grid as the loaded posts */}
        <ListStackSkeleton rows={3} className="post-grid" />

    </div>
}

export const PostSkeleton = () => {
    return (
        <div>

            <div className="bg-text/10 h-[70vh] animate-pulse"></div>

            <div className="p-4">
                <div className="flex items-center   gap-3">
                    <div data-avatar className="h-14 w-14 animate-pulse rounded-full bg-text/10" />
                    <div className="flex-1 space-y-2">
                        <div className="h-4 w-2/5 animate-pulse rounded-full bg-text/10" />
                        <div className="h-3 w-3/4 animate-pulse rounded-full bg-text/10" />
                    </div>
                </div>
            </div>

            <div className="h-20 animate-pulse bg-text/10 mx-4 rounded-xl"></div>

        </div>
    )
}

export const ChatSkeleton = ({ embedded }: { embedded?: boolean } = {}) => {
    // [side, width] of each placeholder bubble, like a real conversation
    const bubbles: [("l" | "r"), string][] = [["l", "w-2/5"], ["r", "w-1/3"], ["l", "w-1/2"], ["r", "w-1/4"], ["l", "w-1/3"]]
    return (
        <div className={`flex flex-col overflow-hidden bg-paper ${embedded ? "h-full" : "h-[100dvh]"}`}>
            {/* header: avatar + name, same height as the room header */}
            <div className="flex h-20 shrink-0 items-center gap-3 border-b border-text/10 px-6 md:h-[var(--header-h)]">
                <div data-avatar className="h-11 w-11 animate-pulse rounded-full bg-text/10" />
                <div className="space-y-2">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-text/10" />
                    <div className="h-3 w-20 animate-pulse rounded-full bg-text/10" />
                </div>
            </div>

            {/* messages */}
            <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
                {bubbles.map(([side, w], i) => (
                    <div key={i} className={`h-14 animate-pulse rounded-2xl bg-text/10 ${w} ${side === "r" ? "self-end rounded-br-md" : "self-start rounded-bl-md"}`} />
                ))}
            </div>

            {/* composer */}
            <div className="shrink-0 px-4 pb-5 pt-2">
                <div className="flex h-12 w-full animate-pulse items-center justify-end rounded-full bg-text/10 pr-2">
                    <div data-avatar className="h-9 w-9 rounded-full bg-text/10" />
                </div>
            </div>
        </div>
    )
}
