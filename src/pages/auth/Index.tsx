
import AuthShell, { glassLink, glassPrimary, glassSecondary } from "../../components/base/AuthShell"
// import GoogleIcon from "../../assets/google-logo.png"
import { useNavigate } from "react-router"
import { PhoneIcon } from "@heroicons/react/24/solid"
import { useEffect, useRef, useState } from "react"
import Sheet from "../../components/base/Sheet"
import { useIsDesktop } from "../../hooks/media"
import { useUserStore } from "../../store/auth"
import { finishLogin } from "../../utils/authRedirect"
import {
    clearGooglePopup,
    createGoogleAuthUrl,
    exchangeGoogleCode,
    isExpectedState,
    listenForGoogleResult,
    openGooglePopup,
} from "../../utils/googleAuth"

export function GoogleMark() {
    return (
        <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden className="shrink-0">
            <path
                fill="#FFC107"
                d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
            />
            <path
                fill="#FF3D00"
                d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
            />
            <path
                fill="#4CAF50"
                d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
            />
            <path
                fill="#1976D2"
                d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
            />
        </svg>
    )
}

const Index = () => {

    const navigate = useNavigate()

    const isDesktop = useIsDesktop()
    const { login } = useUserStore()

    // desktop popup flow: "waiting" while the Google window is open,
    // "exchanging" while we swap the code for a session
    const [googleStatus, setGoogleStatus] = useState<"idle" | "waiting" | "exchanging">("idle")
    const [googleError, setGoogleError] = useState("")
    const popupRef = useRef<Window | null>(null)
    const urlRef = useRef("")

    useEffect(() => {
        if (googleStatus !== "waiting") return
        return listenForGoogleResult(async ({ code, state, error }) => {
            clearGooglePopup()
            if (error || !code) {
                setGoogleStatus("idle")
                setGoogleError(error === "access_denied" ? "Google sign-in was cancelled." : "Google sign-in didn't complete. Please try again.")
                return
            }
            if (!isExpectedState(state)) {
                setGoogleStatus("idle")
                setGoogleError("That sign-in attempt expired. Please try again.")
                return
            }
            setGoogleStatus("exchanging")
            try {
                const res = await exchangeGoogleCode({ code, state })
                if (res.status !== 200 || !res.data?.token) throw new Error(res.msg || "failed")
                login(res.data)
                setGoogleStatus("idle")
                finishLogin(navigate, res.data.user?.ID)
            } catch {
                setGoogleStatus("idle")
                setGoogleError("We couldn't finish signing you in with Google. Please try again.")
            }
        })
    }, [googleStatus, login, navigate])

    function handleGoogleLogin() {
        setGoogleError("")
        const { state, url } = createGoogleAuthUrl()

        // phones: full-page redirect, back via /auth/google
        if (!isDesktop) {
            window.location.href = url
            return
        }

        // desktop: keep the app in place and sign in through a popup
        const popup = openGooglePopup(url, state)
        if (!popup) {
            // popup blocked: fall back to the redirect
            window.location.href = url
            return
        }
        popupRef.current = popup
        urlRef.current = url
        setGoogleStatus("waiting")
    }

    const reopenPopup = () => {
        const popup = popupRef.current
        if (popup && !popup.closed) popup.focus()
        else handleGoogleLogin()
    }

    const cancelGoogle = () => {
        clearGooglePopup()
        try { popupRef.current?.close() } catch { /* window may already be gone */ }
        setGoogleStatus("idle")
    }

    return (
        <AuthShell>
            <div className="w-full text-center">
                <h2 className="text-3xl font-semibold tracking-tight">Welcome</h2>
                <p className="mt-2 text-white/75">Sign in or create an account to continue</p>
            </div>

            <div className="mt-4 flex w-full flex-col gap-3">
                <button onClick={() => navigate("/auth/phone")} className={glassPrimary}>
                    <PhoneIcon className="h-5 w-5" />
                    <span>Continue with phone number</span>
                </button>
                <button onClick={handleGoogleLogin} className={glassSecondary}>
                    <GoogleMark />
                    <span>Continue with Google</span>
                </button>
            </div>

            <div className="flex w-full items-center gap-3 text-xs uppercase tracking-wider text-white/50">
                <span className="h-px flex-1 bg-white/20" />
                or
                <span className="h-px flex-1 bg-white/20" />
            </div>

            <button onClick={() => navigate("/tabs/user")} className={glassLink}>
                Browse rentals without an account
            </button>

            {googleError && (
                <p role="alert" className="w-full rounded-xl bg-red-500/20 px-4 py-3 text-center text-sm text-white">
                    {googleError}
                </p>
            )}

            <p className="mt-2 text-center text-xs leading-relaxed text-white/55">
                By continuing you agree to our{" "}
                <button onClick={() => navigate("/terms")} className="underline underline-offset-2 hover:text-white">Terms</button>
                {" "}and{" "}
                <button onClick={() => navigate("/privacy-policy")} className="underline underline-offset-2 hover:text-white">Privacy policy</button>.
            </p>

            {/* desktop: shown while the Google window is open */}
            <Sheet open={googleStatus !== "idle"} onDismiss={cancelGoogle} dismissible={googleStatus === "waiting"}>
                <div className="flex flex-col items-center gap-4 px-2 pb-8 pt-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white">
                        <div className="scale-125"><GoogleMark /></div>
                    </div>
                    {googleStatus === "exchanging" ? (
                        <>
                            <h3 className="text-xl font-semibold">Signing you in…</h3>
                            <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-text/20 border-t-primary" />
                        </>
                    ) : (
                        <>
                            <h3 className="text-xl font-semibold">Continue in the Google window</h3>
                            <p className="max-w-xs text-text/60">
                                Choose your Google account in the window that opened. You'll be signed in here automatically.
                            </p>
                            <div className="mt-2 flex w-full gap-3">
                                <button onClick={cancelGoogle} className="btn flex-1 rounded-full bg-pale">Cancel</button>
                                <button onClick={reopenPopup} className="btn flex-1 rounded-full bg-primary text-white">Show window</button>
                            </div>
                        </>
                    )}
                </div>
            </Sheet>
        </AuthShell>
    )
}

export default Index