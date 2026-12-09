import { Post } from "../../api"
import { UserI } from "../store/auth"

/*
 * Google sign-in.
 *  - phones: full-page redirect (Google -> /auth/google -> back into the app)
 *  - desktop: a centred popup window; the app stays put behind a modal.
 *
 * Google's sign-in pages refuse to load in iframes, so a popup is the
 * in-place option. Google also sets Cross-Origin-Opener-Policy, which cuts
 * the popup off from window.opener, so the result travels back over a
 * BroadcastChannel (with a localStorage-event fallback) instead.
 */

const STATE_KEY = "google_oauth_state" // sessionStorage, checked on return
const POPUP_KEY = "google_oauth_popup" // localStorage: state of an open popup flow
const RESULT_KEY = "google_oauth_result" // localStorage fallback transport
const CHANNEL = "mb-google-oauth"

export interface GoogleResult {
    code?: string | null
    state?: string | null
    error?: string | null
}

export interface GoogleAuthResponse {
    token: string
    user: UserI
}

/** New state + the Google consent URL */
export const createGoogleAuthUrl = () => {
    const state = crypto.randomUUID()
    sessionStorage.setItem(STATE_KEY, state)

    const params = new URLSearchParams({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        // must match the redirect URI registered with Google (the /auth/google page)
        redirect_uri: import.meta.env.VITE_GOOGLE_REDIRECT_URL,
        response_type: "code",
        scope: "openid email profile",
        state,
        access_type: "online",
        prompt: "select_account",
    })
    return { state, url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` }
}

export const isExpectedState = (state?: string | null) =>
    Boolean(state) && sessionStorage.getItem(STATE_KEY) === state

/** Opens the consent screen in a centred popup. Returns null if it was blocked. */
export const openGooglePopup = (url: string, state: string): Window | null => {
    const w = 500
    const h = 640
    const left = Math.max(0, window.screenX + (window.outerWidth - w) / 2)
    const top = Math.max(0, window.screenY + (window.outerHeight - h) / 2.5)
    localStorage.setItem(POPUP_KEY, state)
    const popup = window.open(
        url,
        "mb-google-signin",
        `popup=yes,width=${w},height=${h},left=${Math.round(left)},top=${Math.round(top)}`
    )
    if (!popup) localStorage.removeItem(POPUP_KEY)
    return popup
}

export const clearGooglePopup = () => localStorage.removeItem(POPUP_KEY)

/**
 * Called on /auth/google. If this page is the popup of a desktop sign-in,
 * hands the result to the main window and returns true (caller closes).
 */
export const sendResultToMainWindow = (result: GoogleResult): boolean => {
    const pending = localStorage.getItem(POPUP_KEY)
    if (!pending || pending !== result.state) return false

    try {
        const channel = new BroadcastChannel(CHANNEL)
        channel.postMessage(result)
        channel.close()
    } catch {
        // no BroadcastChannel: the storage event below still delivers it
    }
    localStorage.setItem(RESULT_KEY, JSON.stringify({ ...result, ts: Date.now() }))
    localStorage.removeItem(RESULT_KEY)
    return true
}

/** Main window: receive the popup's result. Returns an unsubscribe function. */
export const listenForGoogleResult = (onResult: (r: GoogleResult) => void) => {
    let done = false
    const handle = (r: GoogleResult) => {
        if (done) return
        done = true
        onResult(r)
    }

    let channel: BroadcastChannel | null = null
    try {
        channel = new BroadcastChannel(CHANNEL)
        channel.onmessage = (e) => handle(e.data as GoogleResult)
    } catch {
        channel = null
    }
    const onStorage = (e: StorageEvent) => {
        if (e.key !== RESULT_KEY || !e.newValue) return
        try {
            handle(JSON.parse(e.newValue) as GoogleResult)
        } catch {
            /* ignore malformed */
        }
    }
    window.addEventListener("storage", onStorage)

    return () => {
        channel?.close()
        window.removeEventListener("storage", onStorage)
    }
}

/** Swaps the Google code for our session */
export const exchangeGoogleCode = (body: { code: string; state?: string | null }) =>
    Post<typeof body, GoogleAuthResponse>("users/auth/google/callback", body)
