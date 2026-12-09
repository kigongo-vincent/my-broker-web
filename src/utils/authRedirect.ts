import { useEffect, useRef } from "react"
import { NavigateFunction } from "react-router"

/*
 * "Return to where I was" after login.
 *
 * When a guest hits something that needs an account we remember:
 *   - path:   where to send them back to (defaults to the current page)
 *   - action: an optional key for something to finish once they are back,
 *             e.g. "favourite:42" (the Post card with ID 42 completes the like)
 *
 * The intent lives in sessionStorage so it survives the Google OAuth round
 * trip, and the /auth URL also carries ?redirect=<path> so the target is
 * visible and works for deep links. Only same-app paths are accepted.
 */

const INTENT_KEY = "auth_intent"
const PENDING_KEY = "auth_pending_action"
const MAX_AGE_MS = 30 * 60 * 1000

export interface AuthIntent {
    path?: string
    action?: string
}

interface StoredIntent {
    path: string
    action?: string
    ts: number
}

// Same-app, non-auth paths only: no "//evil.com", no absolute URLs, no loops back into /auth
export const isSafeRedirect = (path: unknown): path is string =>
    typeof path === "string" &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.startsWith("/\\") &&
    !path.startsWith("/auth")

export const currentPath = () =>
    typeof window === "undefined" ? "/" : window.location.pathname + window.location.search

const storage = () => {
    try {
        return window.sessionStorage
    } catch {
        return null
    }
}

export const rememberIntent = (intent: AuthIntent = {}) => {
    const path = intent.path ?? currentPath()
    if (!isSafeRedirect(path)) return
    const value: StoredIntent = { path, action: intent.action, ts: Date.now() }
    storage()?.setItem(INTENT_KEY, JSON.stringify(value))
}

/** Remembers the intent and returns the /auth URL to navigate to */
export const loginUrl = (intent: AuthIntent = {}) => {
    rememberIntent(intent)
    const path = intent.path ?? currentPath()
    return isSafeRedirect(path) ? `/auth?redirect=${encodeURIComponent(path)}` : "/auth"
}

/** On the auth screens: adopt ?redirect= from the URL (deep links, AuthProtector) */
export const captureRedirectParam = () => {
    const param = new URLSearchParams(window.location.search).get("redirect")
    if (!isSafeRedirect(param)) return
    // keep an action stored for the same path (it came from loginUrl)
    const existing = readIntent()
    if (existing?.path === param) return
    rememberIntent({ path: param })
}

const readIntent = (): StoredIntent | null => {
    try {
        const raw = storage()?.getItem(INTENT_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw) as StoredIntent
        if (!isSafeRedirect(parsed?.path) || Date.now() - parsed.ts > MAX_AGE_MS) return null
        return parsed
    } catch {
        return null
    }
}

export const clearIntent = () => storage()?.removeItem(INTENT_KEY)

/**
 * Call after a successful login: sends the person back to where they were and
 * queues the action they wanted. Falls back to the home feed.
 */
export const finishLogin = (navigate: NavigateFunction, userId?: number | string) => {
    const intent = readIntent()
    clearIntent()

    if (!intent) {
        navigate("/tabs/user/", { replace: true })
        return
    }
    // the profile link needs the id we only know after login
    if (intent.action === "open-profile" && userId !== undefined) {
        navigate(`/profile/${userId}`, { replace: true })
        return
    }
    if (intent.action) storage()?.setItem(PENDING_KEY, intent.action)
    navigate(intent.path, { replace: true })
}

/**
 * Runs `run` once if the action the person wanted before logging in matches
 * `key` (e.g. the Post card for "favourite:42"). `ready` lets the caller wait
 * until it can act (signed in, data loaded).
 */
export const useResumeAction = (key: string | undefined, run: () => void, ready = true) => {
    const runRef = useRef(run)
    runRef.current = run

    useEffect(() => {
        if (!key || !ready) return
        const pending = storage()?.getItem(PENDING_KEY)
        if (pending !== key) return
        storage()?.removeItem(PENDING_KEY)
        runRef.current()
    }, [key, ready])
}
