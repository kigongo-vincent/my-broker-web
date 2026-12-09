import { useEffect } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router"
import { create } from "zustand"
import { AnimatePresence, motion } from "framer-motion"
import { AdjustmentsHorizontalIcon, XMarkIcon } from "@heroicons/react/24/outline"
import Filter from "../../../../pages/tabs/user/Filter"
import { useUserStore } from "../../../../store/auth"
import { useIsDesktop } from "../../../../hooks/media"
import { loginUrl } from "../../../../utils/authRedirect"

/*
 * Desktop: filters open as a drawer from the right (the filter icon in the
 * search bar toggles it) instead of a separate page. Applying closes it.
 * Phones keep the full Filters page.
 */

export const useFilterSidebar = create<{ open: boolean; toggle: () => void; close: () => void }>((set) => ({
    open: false,
    toggle: () => set((s) => ({ open: !s.open })),
    close: () => set({ open: false }),
}))

const ease = [0.22, 1, 0.36, 1] as const

const FilterSidebar = () => {
    const { open, close } = useFilterSidebar()
    const isDesktop = useIsDesktop()
    const { token } = useUserStore()
    const navigate = useNavigate()

    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [open, close])

    if (!isDesktop) return null

    return createPortal(
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        key="filter-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease }}
                        onClick={close}
                        className="fixed inset-0 z-[95] bg-black/30 backdrop-blur-sm"
                    />
                    <motion.aside
                        key="filter-drawer"
                        role="dialog"
                        aria-label="Filters"
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ duration: 0.28, ease }}
                        className="fixed inset-y-0 right-0 z-[96] flex w-[26rem] max-w-[90vw] flex-col bg-elevated"
                    >
                        <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between border-b border-text/10 px-5">
                            <p className="text-lg font-semibold">Filters</p>
                            <button onClick={close} aria-label="Close filters" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-pale">
                                <XMarkIcon className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="min-h-0 flex-1">
                            {token ? (
                                <Filter embedded onApplied={close} />
                            ) : (
                                // filters need an account (same as the mobile filter button)
                                <div className="flex flex-col items-start gap-3 p-6">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-pale text-primary">
                                        <AdjustmentsHorizontalIcon className="h-6 w-6" />
                                    </span>
                                    <p className="text-lg font-semibold">Filter listings</p>
                                    <p className="text-sm text-text/60">Log in to filter by area, price, rooms and more.</p>
                                    <button onClick={() => { close(); navigate(loginUrl()) }} className="btn mt-1 h-11 rounded-full bg-primary px-5 text-white">
                                        Log in to filter
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.aside>
                </>
            )}
        </AnimatePresence>,
        document.body
    )
}

export default FilterSidebar
