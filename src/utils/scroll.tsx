// src/providers/SmoothScrollProvider.tsx
import { createContext, useContext, useEffect, useRef, ReactNode } from "react"
import Lenis from "lenis"
import { Get } from "../../api"
import { useUserStore } from "../store/auth"
import { useAppStore } from "../store/app"

const LenisContext = createContext<Lenis | null>(null)

export const useLenis = () => useContext(LenisContext)

interface Props {
    children: ReactNode
}

const SmoothScrollProvider = ({ children }: Props) => {
    const lenisRef = useRef<Lenis | null>(null)

    useEffect(() => {
        // Lenis cancels wheel events to drive the *window* scroll, but the window
        // never scrolls here (each page has its own scroll container), so on
        // mouse / trackpad devices it would block scrolling entirely.
        // Touch devices are unaffected by it, so only run it there.
        if (window.matchMedia("(pointer: fine)").matches) return

        const lenis = new Lenis({
            duration: 1.1,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // ease-out expo, spring-ish feel
            smoothWheel: true,
            touchMultiplier: 1.5,
        })

        lenisRef.current = lenis

        let rafId: number
        function raf(time: number) {
            lenis.raf(time)
            rafId = requestAnimationFrame(raf)
        }
        rafId = requestAnimationFrame(raf)

        return () => {
            cancelAnimationFrame(rafId)
            lenis.destroy()
        }
    }, [])

    const { token } = useUserStore()

    const handleCatcherClick = async () => {
        if (token != "") {
            await Get<unknown>("me/last-seen")
            // if (status != 200) {
            //     logout()
            // }
            handleGetNewMessages()
        }
    }

    const { setUnread } = useAppStore()

    const handleGetNewMessages = async () => {
        const { data } = await Get<{ count: number }>("chats/unread")
        setUnread(data?.count)
    }

    useEffect(() => {
        handleCatcherClick()
    }, [])

    return (
        <LenisContext.Provider value={lenisRef.current}>
            <div onClick={handleCatcherClick}>
                {children}
            </div>
        </LenisContext.Provider>
    )
}

export default SmoothScrollProvider