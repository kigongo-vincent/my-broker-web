import { useEffect, useRef } from "react"

/*
 * Lets the on-screen keypads (phone number, pin) also take the physical
 * keyboard: digits type, Backspace deletes, Escape clears.
 * Ignored while focus is in a real text field (e.g. the country search).
 */
export const useKeyboardKeypad = (onKey: (key: string) => void, enabled = true) => {
    const handler = useRef(onKey)
    handler.current = onKey

    useEffect(() => {
        if (!enabled) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return
            const t = e.target as HTMLElement | null
            if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return

            if (/^[0-9]$/.test(e.key)) handler.current(e.key)
            else if (e.key === "Backspace") handler.current("⌫")
            else if (e.key === "Escape") handler.current("Clear")
            else return
            e.preventDefault()
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [enabled])
}
