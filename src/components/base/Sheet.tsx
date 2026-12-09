import { ReactNode, RefObject, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "framer-motion"
import { XMarkIcon } from "@heroicons/react/24/solid"
import { BottomSheet } from "react-spring-bottom-sheet"
import "react-spring-bottom-sheet/dist/style.css"
import { useIsDesktop } from "../../hooks/media"

/*
 * One component for "show something over the page":
 *   - phones:   a bottom sheet (unchanged mobile behaviour)
 *   - desktop:  a popover next to `anchorRef` when given, otherwise a centred dialog
 */

export interface SheetProps {
    open: boolean
    onDismiss: () => void
    children: ReactNode
    /** class for the mobile bottom sheet */
    className?: string
    /** dialog width on desktop */
    size?: "sm" | "md" | "lg"
    /** false = the user must pick an action (no close button / outside click) */
    dismissible?: boolean
    /** element to attach a desktop popover to (menus) */
    anchorRef?: RefObject<HTMLElement | null>
}

const SIZES = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-4xl",
}

const ease = [0.22, 1, 0.36, 1] as const

const useEscape = (active: boolean, onEscape: () => void) => {
    useEffect(() => {
        if (!active) return
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape()
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [active, onEscape])
}

const Dialog = ({ open, onDismiss, children, size = "sm", dismissible = true }: SheetProps) => {
    useEscape(open && dismissible, onDismiss)

    return createPortal(
        <AnimatePresence>
            {open && (
                <motion.div
                    key="dialog-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease }}
                    onPointerDown={(e) => dismissible && e.target === e.currentTarget && onDismiss()}
                    className="fixed inset-0 z-100 flex items-center justify-center bg-black/30 backdrop-blur-sm p-6"
                >
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ duration: 0.2, ease }}
                        className={`relative w-full ${SIZES[size]} max-h-[90vh] overflow-y-auto rounded-2xl bg-elevated px-4 shadow-2xl shadow-black/40`}
                    >
                        {dismissible && (
                            <button
                                onClick={onDismiss}
                                aria-label="Close"
                                className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-text/60 hover:bg-text/10 hover:text-text"
                            >
                                <XMarkIcon className="h-5 w-5" />
                            </button>
                        )}
                        {children}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    )
}

const POPOVER_WIDTH = 288 // px, w-72

const Popover = ({ open, onDismiss, children, anchorRef }: SheetProps) => {
    const panelRef = useRef<HTMLDivElement>(null)
    const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number }>({ left: 0 })

    useEscape(open, onDismiss)

    // place below the anchor, right-aligned; flip above if there is no room
    useLayoutEffect(() => {
        if (!open || !anchorRef?.current) return
        const place = () => {
            const r = anchorRef.current!.getBoundingClientRect()
            const left = Math.max(8, Math.min(r.right - POPOVER_WIDTH, window.innerWidth - POPOVER_WIDTH - 8))
            const spaceBelow = window.innerHeight - r.bottom
            setPos(spaceBelow > 320 ? { top: r.bottom + 6, left } : { bottom: window.innerHeight - r.top + 6, left })
        }
        place()
        window.addEventListener("resize", place)
        // any scroll moves the anchor; just close like native menus do
        window.addEventListener("scroll", onDismiss, true)
        return () => {
            window.removeEventListener("resize", place)
            window.removeEventListener("scroll", onDismiss, true)
        }
    }, [open, anchorRef, onDismiss])

    return createPortal(
        <AnimatePresence>
            {open && (
                // clear, blurred backdrop; clicking it closes the menu
                <motion.div
                    key="popover-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.14, ease }}
                    onPointerDown={(e) => { e.stopPropagation(); onDismiss() }}
                    onClick={(e) => e.stopPropagation()}
                    className="popover-backdrop fixed inset-0 z-99 bg-transparent backdrop-blur-sm"
                />
            )}
            {open && (
                <motion.div
                    key="popover-panel"
                    ref={panelRef}
                    role="menu"
                    initial={{ opacity: 0, scale: 0.97, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: -4 }}
                    transition={{ duration: 0.14, ease }}
                    onClick={(e) => e.stopPropagation()}
                    style={{ ...pos, width: POPOVER_WIDTH }}
                    className="popover fixed z-100 overflow-hidden rounded-xl bg-elevated p-1.5 shadow-2xl shadow-black/40"
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    )
}

const Sheet = (props: SheetProps) => {
    const isDesktop = useIsDesktop()
    const { open, onDismiss, children, className, dismissible = true, anchorRef } = props

    if (isDesktop) {
        return anchorRef ? <Popover {...props} /> : <Dialog {...props} />
    }

    return (
        <BottomSheet open={open} onDismiss={dismissible ? onDismiss : () => { }} className={className}>
            {children}
        </BottomSheet>
    )
}

export default Sheet
