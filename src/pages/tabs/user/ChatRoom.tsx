import { formatAmount, formatLocation, User } from "../../../components/pages/tabs/Post"
// import BGL from "../../../assets/light.png"
// import BGD from "../../../assets/dark.png"
/** chat background, also used behind the desktop Messages empty state */
import { Activity, RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Sheet from "../../../components/base/Sheet"
import Lineicons from "@lineiconshq/react-lineicons"
import { ArrowLeftOutlined, CheckSolid, HandTakingUserSolid, MenuMeatballs1Solid, Trash3Solid, User4Solid, XmarkSolid } from "@lineiconshq/free-icons"
import { UserI, useUserStore } from "../../../store/auth"
import FlexRender from "../../../components/base/FlexRender"
import { PaperAirplaneIcon } from "@heroicons/react/20/solid"
import { Navigate, useLocation, useNavigate, useParams } from "react-router"
import { useIsDesktop } from "../../../hooks/media"
import { ChatMessageI, ChatRoomI } from "../../../hooks/chats"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { PostI } from "../../../components/pages/tabs/Post"
import { DeleteReq, Post } from "../../../../api"
import { useAppStore } from "../../../store/app"
import Loader from "../../../components/base/Loader"
// import { BottomSheet } from "react-spring-bottom-sheet"
import { ChatSkeleton } from "../../../components/base/PageSkeleton"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type MessageType = "chat" | "typing" | "delivered" | "read" | "presence" | "error"

export interface IncomingMessage<T> {
    type: MessageType
    to: number
    room_id: number
    data: T
}

export interface OutgoingMessage<T> {
    id?: string
    type: MessageType
    from: number
    to: number
    room_id?: number
    data: T
    timestamp?: string // ISO 8601 date string
}

interface SocketPayload {
    type?: string
    message?: ChatMessageI
}

// ---------------------------------------------------------------------------
// React Query keys — centralized so cache reads/writes stay in sync
// ---------------------------------------------------------------------------

const chatKeys = {
    room: (roomId?: string) => ["chat_room", roomId] as const,
}

// ---------------------------------------------------------------------------
// Query fn: fetch (or create) the room + its message history
// ---------------------------------------------------------------------------

const fetchChatRoom = (userId: number, partnerId: number) =>
    Post<{ users: number[] }, ChatRoomI>(`chats/room`, {
        users: [userId, partnerId],
    })

// ---------------------------------------------------------------------------
// Mutation fn: send a message over HTTP
// ---------------------------------------------------------------------------

const sendChatMessage = (payload: OutgoingMessage<ChatMessageI>) =>
    Post<OutgoingMessage<ChatMessageI>, unknown>("chats/send", payload)

// ---------------------------------------------------------------------------
// Hook: useChatSocket
// Owns the websocket lifecycle; on incoming "message" events it writes
// directly into the React Query cache for the room, so <ChatRoom /> never
// needs its own useState for messages.
// ---------------------------------------------------------------------------

const useChatSocket = (roomId: string | undefined, currentUserId: number | undefined) => {
    const queryClient = useQueryClient()
    const socketRef = useRef<WebSocket | null>(null)

    useEffect(() => {
        if (!roomId) return

        const numericRoomId = Number(roomId)
        const apiBase = import.meta.env.VITE_API_URL || ""
        const rawAuth = localStorage.getItem("_jdncjnsckchsbchkbcknsncknksjncchbfk")
        const token = rawAuth ? JSON.parse(rawAuth || "{}").state?.token : ""
        const socketUrl = `${apiBase.replace(/^http/, "ws")}/chats/ws?wsat=${token}`

        const socket = new WebSocket(socketUrl)
        socketRef.current = socket

        socket.addEventListener("open", () => {
            socket.send(JSON.stringify({ type: "join", roomId: numericRoomId }))
        })

        socket.addEventListener("message", (event) => {
            try {
                const payload: SocketPayload = JSON.parse(event.data)
                if (payload?.type === "message" && payload?.message) {
                    const incoming = payload.message

                    const newMessage: ChatMessageI = {
                        ID: incoming.ID,
                        RoomID: incoming.RoomID,
                        SenderID: incoming.SenderID,
                        CreatedAt: incoming.CreatedAt,
                        UpdatedAt: incoming.UpdatedAt,
                        Text: incoming.Text || "",
                        Attachment: incoming.Attachment,
                        Sender:
                            incoming.SenderID !== currentUserId && incoming.Sender
                                ? ({ ...incoming.Sender } as UserI)
                                : undefined,
                    }

                    queryClient.setQueryData<{ data?: ChatRoomI } | undefined>(
                        chatKeys.room(roomId),
                        (old) => {
                            if (!old?.data) return old
                            return {
                                ...old,
                                data: {
                                    ...old.data,
                                    Messages: [...(old.data.Messages || []), newMessage],
                                },
                            }
                        }
                    )
                }
            } catch {
                // ignore malformed socket payloads
            }
        })

        return () => {
            socket.close()
            socketRef.current = null
        }
    }, [roomId, currentUserId, queryClient])

    return socketRef
}

// ---------------------------------------------------------------------------
// Hook: useChatRoomData
// Wraps the room query + send mutation, and does the optimistic cache update
// on send so the sender sees their message immediately.
// ---------------------------------------------------------------------------

const useChatRoomData = (partnerId: string | undefined, currentUser: UserI | undefined) => {
    const queryClient = useQueryClient()

    const roomQuery = useQuery({
        queryKey: chatKeys.room(partnerId),
        queryFn: () => fetchChatRoom(currentUser?.ID || 0, partnerId ? +partnerId : 0),
        enabled: !!partnerId,
    })

    const sendMutation = useMutation({
        mutationFn: sendChatMessage,
        onMutate: async (payload) => {
            // 1. Cancel any in-flight refetches FIRST so they can't overwrite
            //    the optimistic update we're about to write.
            await queryClient.cancelQueries({ queryKey: chatKeys.room(partnerId) })

            // 2. Snapshot the previous value for rollback.
            const previous = queryClient.getQueryData<ChatRoomI>(chatKeys.room(partnerId))

            // 3. Build and write the optimistic message.
            const optimisticMessage: ChatMessageI = {
                ID: Date.now() * -1,
                senderId: payload.from,
                postId: payload.data.postId,
                text: payload.data.text,
                post: payload.data.post,
                CreatedAt: new Date().toISOString(),
            }

            queryClient.setQueryData<{ data?: ChatRoomI } | undefined>(
                chatKeys.room(partnerId),
                (old) => {
                    if (!old?.data) return old
                    return {
                        ...old,
                        data: {
                            ...old.data,
                            Messages: [...(old.data.Messages || []), optimisticMessage],
                        },
                    }
                }
            )

            return { previous }
        },
        onError: (_err, _payload, context) => {
            if (context?.previous) {
                queryClient.setQueryData(chatKeys.room(partnerId), context.previous)
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: chatKeys.room(partnerId) })
        },
    })

    return { roomQuery, sendMutation }
}

// ---------------------------------------------------------------------------
// Presentational: Message bubble
// ---------------------------------------------------------------------------

// A listing shared in chat: small preview (cover, price, area), opens the listing
const AttachedPost = ({ post, mine }: { post: PostI; mine: boolean }) => {
    const navigate = useNavigate()
    const cover = post.assets?.find(a => a.type === "image" || a.type === "thumb")?.url
    const amount = Number(post.price?.amount)
    const open = () => navigate(post.source === "tiktok" ? `/post/tiktok/${post.ID}` : `/post/${post.ID}`)
    return (
        <button
            onClick={open}
            className={`flex w-72 max-w-[80%] items-center gap-3 rounded-xl bg-elevated p-2 pr-3 text-left transition-opacity hover:opacity-90 ${mine ? "self-end" : "self-start"}`}
        >
            {cover
                ? <img src={cover} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                : <span className="h-14 w-14 shrink-0 rounded-lg bg-pale" />}
            <span className="min-w-0">
                {amount > 0 && (
                    <span className="block truncate font-medium">
                        {post.price.currency} {formatAmount(amount)} <span className="text-xs font-normal text-text/60">/ month</span>
                    </span>
                )}
                <span className="block truncate text-xs text-text/60">{formatLocation(post.location?.name || "") || "View listing"}</span>
            </span>
        </button>
    )
}

const Message = ({ senderId, Attachment, text, CreatedAt, post, isRead }: Partial<ChatMessageI>) => {

    const { user } = useUserStore()
    const mine = Number((user as UserI)?.ID) == senderId

    return (
        <>
            <div className={`flex w-max max-w-[80%] flex-col gap-1 rounded-2xl px-4 py-2.5 md:max-w-[65%] ${mine ? "self-end rounded-br-md bg-primary text-white" : "self-start rounded-bl-md bg-elevated text-text"}`}>
                <span>{text}</span>

                {Attachment && (
                    <div>
                        <img src={Attachment} className="rounded-3xl mt-4" alt="" />
                    </div>
                )}
                <div className={`flex items-center gap-1 self-end text-xs ${mine ? "text-white/75" : "text-text/50"}`}>
                    {CreatedAt ? new Date(CreatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                    <div className="flex items-center">
                        <Lineicons icon={CheckSolid} size={16} />
                        {
                            isRead && <Lineicons icon={CheckSolid} size={16} className="-ml-3" />
                        }
                    </div>
                </div>
            </div>
            {post?.ID != 0 && post && <AttachedPost post={post} mine={mine} />}
        </>
    )
}

// ---------------------------------------------------------------------------
// Presentational: Header
// ---------------------------------------------------------------------------

interface ChatHeaderProps {
    partnerName?: string
    partnerPhoto?: string
    partnerLastSeen?: string
    partnerId: number
    onBack: () => void
    onOpenMenu: () => void
    /** the ⋮ button; the actions menu anchors to it on desktop */
    menuRef?: RefObject<HTMLButtonElement | null>
}

const ChatHeader = ({ partnerName, partnerPhoto, partnerLastSeen, onBack, onOpenMenu, partnerId, menuRef }: ChatHeaderProps) => {

    return (
        <div className="w-full">
            <div className="flex w-full items-center justify-between border-b border-text/10 bg-paper/80 px-6 backdrop-blur-lg md:h-[var(--header-h)]">
                <div className="flex items-center ">
                    <button onClick={onBack} className="btn pl-0 md:hidden">
                        <Lineicons icon={ArrowLeftOutlined} />
                    </button>
                    <User
                        ID={partnerId}
                        name={partnerName || "Conversation"}
                        photo={partnerPhoto}
                        noActions
                        lastSeen={partnerLastSeen ? ` ${partnerLastSeen}` : "online"}
                    />
                </div>

                <button ref={menuRef} onClick={onOpenMenu} aria-label="Chat options" className="h-12 w-12 flex items-center justify-center rounded-full hover:bg-pale">
                    <Lineicons icon={MenuMeatballs1Solid} className="transform rotate-z-[90deg]" />
                </button>
            </div>
        </div>
    )
}

// ---------------------------------------------------------------------------
// Presentational: Message list
// This is now the ONLY scrollable element in the whole screen.
// ---------------------------------------------------------------------------

interface MessageListProps {
    messages: ChatMessageI[]
}

const MessageList = ({ messages }: MessageListProps) => {
    const { getUser } = useUserStore()
    const scrollRef = useRef<HTMLDivElement>(null)
    const messageCount = messages?.length || 0

    const MarkMessagesRead = async () => {
        const msgs = messages?.filter(m => !m?.isRead && m?.senderId != getUser()?.ID)
        if (msgs?.length != 0) {
            await Post<ChatMessageI[], unknown>("chats/mark-read", msgs)
        }
    }

    useEffect(() => {
        MarkMessagesRead()
    }, [messages])

    // Scroll to bottom only when the number of messages actually changes,
    // not on every re-render (e.g. while the user is typing a draft).
    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }, [messageCount])

    return (
        <div className="flex flex-col gap-5 w-full p-4">
            <FlexRender
                emptyContainer={<></>}
                items={messages || []}
                render={(item, index) => <Message {...item} key={item.ID ?? index} />}
            />
            {/* Invisible element at the bottom to target for scrolling */}
            <div ref={scrollRef} />
        </div>
    )
}

// ---------------------------------------------------------------------------
// Presentational: Composer (input + send button)
// No longer fixed / no longer needs the scroll-restore hack — it's a normal
// flex child sitting below the single scroll container, so mobile browsers
// have nothing extraneous to "helpfully" scroll when the input is focused.
// ---------------------------------------------------------------------------

interface ChatComposerProps {
    draft: string
    onDraftChange: (value: string) => void
    onSend: () => void
    sending: boolean
}

const ChatComposer = ({ draft, onDraftChange, onSend, sending }: ChatComposerProps) => {
    return (
        <div className="flex -z-10 dark:bg-paper/90 items-center px-4 pb-5 pt-2 gap-2 w-full">
            <div className="rounded-full flex bg-pale items-center px-4 pr-1 dark:border dark:border-text/10 h-14 flex-1">
                <input
                    value={draft}
                    onChange={(e) => onDraftChange(e.currentTarget.value)}
                    onKeyDown={(e) => e.key === "Enter" && onSend()}
                    type="text"
                    placeholder="say something"
                    className="flex-1 outline-0"
                />
                <button onClick={onSend} disabled={sending} className="h-14 w-16 text-text/60 flex items-center justify-center">
                    <PaperAirplaneIcon className="h-6 w-6" />
                </button>
            </div>
        </div>
    )
}

// ---------------------------------------------------------------------------
// Presentational: User actions menu (report / block / clear / view profile)
// ---------------------------------------------------------------------------

interface UserActionsMenuProps {
    open: boolean
    RoomID: number
    onClose: () => void
    onViewProfile: () => void
    anchorRef?: RefObject<HTMLButtonElement | null>
}

interface UserReport {
    ReporteeID: number
}

const UserActionsMenu = ({ RoomID, open, onClose, onViewProfile, anchorRef }: UserActionsMenuProps) => {
    const [loading, setLoading] = useState(false)
    const { setError, setSuccess } = useAppStore()
    const navigate = useNavigate()
    const { id } = useParams()

    const FileReport = async () => {
        try {
            setLoading(true)
            const { status, msg } = await Post<UserReport, unknown>("me/report", { ReporteeID: id ? +id : 0 })
            if (status != 200) {
                setError({ title: "Failed to file report", body: msg || "" })
            } else {
                setSuccess({ title: "Complaint sent", body: msg || "" })
            }
            onClose?.()

        } catch (error) {
            setError({ title: "Report error", body: "failed to file report" })
        } finally {
            setLoading(false)
        }
    }

    const clearChat = async () => {

        try {
            setLoading(true)
            const { status, msg } = await DeleteReq<unknown>(`chats/clear/${RoomID}`)
            if (status == 200) {
                setSuccess({ title: "Chat cleared", body: msg || "" })
                navigate(-1)
                onClose?.()
            }
            else {
                setError({ title: "Clear chat error", body: msg || "" })
            }
        } catch (error) {
            setError({ title: "Error", body: "something went wrong" })
        } finally {
            setLoading(false)
        }

    }

    return (
        // desktop: popover under the ⋮ button; phones: bottom sheet (see Sheet)
        <Sheet open={open} onDismiss={onClose} anchorRef={anchorRef}>
            <div className="flex flex-col gap-4 px-2 py-6 md:gap-0 md:p-0">
                <button onClick={onViewProfile} className="btn justify-start active:bg-text/10 w-full">
                    <Lineicons icon={User4Solid} />
                    View profile
                </button>

                <button onClick={FileReport} className="btn justify-start gap-5  active:bg-text/10 w-full">
                    <Loader loading={loading}>
                        <Lineicons icon={HandTakingUserSolid} />
                        Report user
                    </Loader>
                </button>
                {/* 
                <button className="btn justify-start gap-5">
                    <Lineicons icon={User4Stroke} />
                    Block user
                </button> */}
                <button onClick={clearChat} className="btn active:bg-text/10 justify-start gap-5 w-full">
                    <Loader loading={loading}>
                        <Lineicons icon={Trash3Solid} />
                        Clear chat
                    </Loader>
                </button>
            </div>
        </Sheet>
    )
}

// ---------------------------------------------------------------------------
// Container: ChatRoom
//
// Layout notes (why this changed):
// - Outer frame uses h-[100dvh] instead of h-screen. 100vh on mobile Safari
//   includes the area behind the address bar; 100dvh doesn't, so the layout
//   no longer overflows and force-scrolls the page itself.
// - The outer frame is a flex column with exactly ONE scrollable descendant:
//   the messages pane (flex-1 min-h-0 overflow-y-auto). Header and composer
//   are normal (non-fixed) flex siblings, so there is no second scroll
//   context fighting the page, and no need to fake-restore scroll position
//   when the input is focused.
// - The selected-post preview is a flex sibling positioned right above the
//   composer instead of `fixed bottom-[10vh]`, so it can't drift if the
//   composer's height ever changes (larger device, safe-area insets, etc).
// ---------------------------------------------------------------------------

interface ChatRoomProps {
    /** desktop Messages page passes the open chat; otherwise it comes from /chat/:id */
    roomId?: string
    /** rendered inside the Messages page (fills its pane instead of the screen) */
    embedded?: boolean
}

const ChatRoom = ({ roomId, embedded }: ChatRoomProps = {}) => {
    const [draft, setDraft] = useState("")
    const [showUserMenu, setShowMenu] = useState<boolean>(false)
    const menuRef = useRef<HTMLButtonElement>(null)
    const navigate = useNavigate()
    const { user } = useUserStore()
    const ParsedUser = user as UserI
    const params = useParams<{ id: string }>()
    const id = roomId ?? params.id
    const { state } = useLocation()
    const { roomQuery, sendMutation } = useChatRoomData(id, ParsedUser)
    const parsedState = (state as { user: UserI })
    useChatSocket(id, ParsedUser?.ID)

    const messages = roomQuery.data?.data?.Messages || []
    const loading = roomQuery?.isLoading

    const partner = useMemo(() => {

        return parsedState?.user ? parsedState?.user : roomQuery.data?.data?.users ? roomQuery.data?.data?.users?.find(u => u?.ID != ParsedUser?.ID) : null
    }, [roomQuery.data?.data])

    const { selectedPost, setSelectedPost } = useAppStore()

    const handleSend = useCallback(() => {
        const trimmed = draft.trim()
        if (!trimmed || !id) return

        setDraft("")
        setSelectedPost(undefined)

        sendMutation.mutate(
            {
                type: "chat",
                from: ParsedUser?.ID ? ParsedUser?.ID : 0,
                to: id ? +id : 0,
                data: {
                    SenderID: ParsedUser?.ID ? ParsedUser?.ID : 0,
                    text: draft,
                    postId: selectedPost?.ID,
                    post: selectedPost
                },
            },
            {
                onSuccess: () => {
                    setDraft("")
                    setSelectedPost(undefined)
                },
            }
        )
    }, [draft, id, ParsedUser?.ID, sendMutation])

    if (loading) {
        return <ChatSkeleton embedded={embedded} />
    }

    return (
        <div className={`relative flex flex-col overflow-hidden bg-paper ${embedded ? "h-full" : "h-[100dvh]"}`}>
            <div aria-hidden="true" className="chat-wallpaper absolute inset-0" />

            {/* Header: normal flex child, reserves its own space. */}
            <div className="relative z-20 shrink-0">
                <ChatHeader
                    partnerId={Number(partner?.ID)}
                    partnerName={partner?.name}
                    partnerPhoto={partner?.photo}
                    partnerLastSeen={partner?.lastSeen}
                    onBack={() => navigate(-1)}
                    onOpenMenu={() => setShowMenu(true)}
                    menuRef={menuRef}
                />
            </div>

            {/* THE ONLY SCROLL CONTAINER on the screen.
                flex-1 + min-h-0 lets this flex child actually shrink to fit
                the remaining space and become scrollable, instead of growing
                past the viewport and pushing a second scrollbar onto the page. */}
            <div className="relative flex-1 min-h-0 overflow-y-auto">
                <MessageList messages={messages} />
            </div>

            <Activity mode={selectedPost ? "visible" : "hidden"}>
                <div className="relative z-10   bg-paper/90 px-5 pb-2 shrink-0">
                    <div className="backdrop-blur-sm w-full bg-paper/80 border-text/10 border flex items-center gap-3 rounded-xl p-4">
                        <img src={selectedPost?.assets[0]?.url} alt="" className="h-16 w-16 object-cover rounded-xl" />
                        <div className="flex flex-col justify-center flex-1">
                            <div className="flex gap-2 items-center">
                                <h2 className=" font-medium">
                                    {selectedPost?.price.currency} {formatAmount(Number(selectedPost?.price.amount))}
                                </h2>
                            </div>

                            <div className="flex items-center gap-1 text-text/50 text-sm">
                                <span>{formatLocation(selectedPost?.location.name || "")}</span>
                            </div>
                        </div>
                        <button onClick={() => setSelectedPost(undefined)} className="justify-self-end  h-16 flex items-center justify-center w-16">
                            <Lineicons icon={XmarkSolid} />
                        </button>
                    </div>
                </div>
            </Activity>

            {/* Composer: normal flex child sitting below the scroll container. */}
            <div className="relative z-20 shrink-0">
                <ChatComposer
                    draft={draft}
                    onDraftChange={setDraft}
                    onSend={handleSend}
                    sending={sendMutation.isPending}
                />
            </div>

            <UserActionsMenu
                anchorRef={menuRef}
                open={showUserMenu}
                RoomID={roomQuery?.data?.data?.ID || 0}
                onClose={() => setShowMenu(false)}
                onViewProfile={() => navigate(`/profile/${partner?.ID}`)}
            />
        </div>
    )
}

/* /chat/:id — on desktop, chats live inside the Messages page (WhatsApp style) */
export const ChatRoute = () => {
    const isDesktop = useIsDesktop()
    const { id } = useParams<{ id: string }>()
    if (isDesktop && id) return <Navigate to={`/tabs/user/chat?c=${id}`} replace />
    return <ChatRoom />
}

export default ChatRoom