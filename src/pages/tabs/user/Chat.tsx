import { useEffect, useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline"
import Search from "../../../components/pages/tabs/home/Search"
import { UserI, useUserStore } from "../../../store/auth"
import { ChatMessageI, ChatRoomI, getChatRooms, Participants } from "../../../hooks/chats"
import { useIsDesktop } from "../../../hooks/media"
import DesktopPageHeader from "../../../components/base/DesktopPageHeader"
import ChatRoom from "./ChatRoom"
import Avatar from "../../../components/base/Avatar"

/*
 * Messages.
 *  - phones: the chat list; tapping a chat opens /chat/:id
 *  - desktop (WhatsApp style): one page, chat list on the left and the open
 *    conversation on the right (?c=<id>), under the shared page header.
 */

type Filter = "All" | "Unread" | "Read"
const FILTERS: Filter[] = ["All", "Unread", "Read"]

const formatTime = (iso?: string) => {
    if (!iso) return ""
    const d = new Date(iso)
    // zero / invalid dates (no timestamp from the API) show nothing
    if (!Number.isFinite(d.getTime()) || d.getFullYear() < 2015) return ""
    const today = new Date()
    const sameDay = d.toDateString() === today.toDateString()
    return sameDay
        ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : d.toLocaleDateString([], { day: "numeric", month: "short" })
}

/* ---------------- one row in the list ---------------- */

const ChatRow = ({ chat, active, onOpen }: { chat: ChatRoomI; active: boolean; onOpen: (id: number) => void }) => {
    const { getUser } = useUserStore()
    const participant = chat?.users ? chat.users[0] : null
    const unread = chat?.lastMessage?.isRead == false && chat?.lastMessage?.senderId != getUser()?.ID

    return (
        <button
            onClick={() => onOpen(Number(participant?.ID ?? 0))}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-pale ${active ? "bg-pale" : ""}`}
        >
            <Avatar name={participant?.name} photo={participant?.photo} className="h-12 w-12" />
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-medium">{participant?.name || "Conversation"}</p>
                    <span className={`shrink-0 text-xs ${unread ? "font-semibold text-danger" : "text-text/50"}`}>
                        {formatTime(chat?.lastMessage?.CreatedAt)}
                    </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className={`truncate text-sm ${unread ? "font-medium text-text" : "text-text/60"}`}>
                        {chat?.lastMessage?.text || "No messages yet"}
                    </p>
                    {unread && <span data-round className="h-2.5 w-2.5 shrink-0 rounded-full bg-danger" aria-label="unread" />}
                </div>
            </div>
        </button>
    )
}

/* ---------------- list (search + filters + rows) ---------------- */

const useChatRooms = () => {
    const [chats, setChats] = useState<ChatRoomI[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const { user } = useUserStore()
    const userId = Number((user as UserI)?.ID ?? 0)

    useEffect(() => {
        let mounted = true
        getChatRooms()
            .then((response) => {
                if (!mounted) return
                const data = response.data as { users: UserI[], lastMessage: ChatMessageI }[]
                setChats(data?.map(i => ({ user: i?.users[0], lastMessage: i?.lastMessage, users: Participants(userId, i?.users) } as ChatRoomI)) || [])
            })
            .catch(() => mounted && setError("Unable to load chats right now"))
            .finally(() => mounted && setLoading(false))
        return () => { mounted = false }
    }, [userId])

    return { chats, loading, error }
}

const ChatList = ({ activeId, onOpen }: { activeId?: number; onOpen: (id: number) => void }) => {
    const { chats, loading, error } = useChatRooms()
    const { getUser } = useUserStore()
    const [filter, setFilter] = useState<Filter>("All")
    const [query, setQuery] = useState("")

    const me = getUser()?.ID
    const isUnread = (c: ChatRoomI) => {
        const m = c?.lastMessage
        return Boolean(m && m.isRead === false && (m.senderId ?? m.SenderID) !== me)
    }
    const isRead = (c: ChatRoomI) => c?.lastMessage?.isRead === true

    // how many chats each tab holds (shown on the desktop tabs)
    const counts: Record<Filter, number> = {
        All: chats.length,
        Unread: chats.filter(isUnread).length,
        Read: chats.filter(isRead).length,
    }

    const filtered = useMemo(() => {
        let list = chats || []
        if (filter === "Read") list = list.filter(isRead)
        if (filter === "Unread") list = list.filter(isUnread)
        const q = query.trim().toLowerCase()
        if (q) list = list.filter(c =>
            c?.users?.some(u => u?.name?.toLowerCase().includes(q) || u?.email?.toLowerCase().includes(q) || u?.phone?.includes(q)) ||
            (c?.lastMessage?.text || c?.lastMessage?.Text || "").toLowerCase().includes(q)
        )
        return list
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chats, filter, query, me])

    const onTabKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
        e.preventDefault()
        const i = FILTERS.indexOf(filter)
        const next = FILTERS[(i + (e.key === "ArrowRight" ? 1 : FILTERS.length - 1)) % FILTERS.length]
        setFilter(next)
        const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=tab]")
        tabs?.[FILTERS.indexOf(next)]?.focus()
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-col gap-3 pb-2">
                <Search placeholder="Search chats" value={query} onChange={(e) => setQuery(e?.currentTarget?.value)} />
                {/* desktop: segmented tabs with counts */}
                <div role="tablist" aria-label="Filter chats" className="hidden grid-cols-3 gap-1 rounded bg-pale p-1 md:grid">
                    {FILTERS.map(f => {
                        const active = filter === f
                        return (
                            <button
                                key={f}
                                role="tab"
                                aria-selected={active}
                                tabIndex={active ? 0 : -1}
                                onClick={() => setFilter(f)}
                                onKeyDown={onTabKey}
                                className={`flex h-9 items-center justify-center gap-2 rounded text-sm transition-colors ${active ? "bg-paper font-medium text-text" : "text-text/60 hover:text-text"}`}
                            >
                                {f}
                                {counts[f] > 0 && (
                                    <span data-round className={`min-w-5 rounded-full px-1.5 py-px text-xs tabular-nums leading-4 ${f === "Unread" ? "bg-danger font-semibold text-white" : active ? "bg-pale text-text/70" : "bg-paper/60 text-text/50"}`}>
                                        {counts[f] > 99 ? "99+" : counts[f]}
                                    </span>
                                )}
                            </button>
                        )
                    })}
                </div>

                {/* phones: chips (unchanged) */}
                <div className="flex gap-2 md:hidden">
                    {FILTERS.map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`rounded-full px-4 py-1.5 text-sm transition-colors ${filter === f ? "bg-primary/15 font-medium text-primary" : "bg-pale text-text/70 hover:text-text"}`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="-mx-3 min-h-0 flex-1 overflow-y-auto px-1 pb-4">
                {loading ? (
                    <div className="space-y-2 px-3 py-2">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="flex items-center gap-3 py-2">
                                <div data-avatar className="h-12 w-12 animate-pulse rounded-full bg-text/10" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 w-2/5 animate-pulse rounded-full bg-text/10" />
                                    <div className="h-3 w-3/4 animate-pulse rounded-full bg-text/10" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <p className="px-3 py-4 text-sm text-danger">{error}</p>
                ) : filtered.length === 0 ? (
                    <p className="px-3 py-8 text-center text-sm text-text/50">
                        {chats.length === 0 ? "No conversations yet. Message an owner from any listing to start one." : "No chats match."}
                    </p>
                ) : (
                    <div className="flex flex-col gap-0.5">
                        {filtered.map((c, i) => (
                            <ChatRow key={i} chat={c} active={activeId !== undefined && Number(c?.users?.[0]?.ID) === activeId} onOpen={onOpen} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

/* ---------------- page ---------------- */

const Chat = () => {
    const navigate = useNavigate()
    const isDesktop = useIsDesktop()
    const [params, setParams] = useSearchParams()
    const openId = params.get("c") || undefined

    if (!isDesktop) {
        return (
            <div className="flex h-full flex-col">
                <div className="h-22 shrink-0"></div>
                <ChatList onOpen={(id) => navigate(`/chat/${id}`)} />
            </div>
        )
    }

    // desktop: list + conversation on one page
    return (
        <div className="flex h-dvh flex-col">
            <DesktopPageHeader title="Messages" />
            <div className="flex min-h-0 flex-1">
                <aside className="flex w-[22rem] shrink-0 flex-col border-r border-text/10 px-4 pt-4 xl:w-[26rem]">
                    <ChatList activeId={openId ? Number(openId) : undefined} onOpen={(id) => setParams({ c: String(id) })} />
                </aside>

                {/* contains the conversation's own fixed elements (skeleton, menus) */}
                <section className="relative min-w-0 flex-1 overflow-hidden [transform:translateZ(0)]">
                    {openId ? (
                        <ChatRoom key={openId} roomId={openId} embedded />
                    ) : (
                        <div className="relative flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
                            <div aria-hidden="true" className="chat-wallpaper absolute inset-0 -z-10" />
                            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-pale text-primary">
                                <ChatBubbleLeftRightIcon className="h-8 w-8" />
                            </span>
                            <p className="text-lg font-semibold">Your messages</p>
                            <p className="max-w-sm text-sm text-text/60">
                                Pick a conversation on the left to read and reply. Chats with owners and agents appear here.
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    )
}

export default Chat
