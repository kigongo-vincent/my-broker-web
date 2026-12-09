import { ReactNode, useEffect, useState } from "react"
import Lineicons from "@lineiconshq/react-lineicons"
import { Camera1Solid, MapMarker1Solid } from "@lineiconshq/free-icons"
import Header from "../../../components/pages/tabs/Header"

/*
 * App permissions: what the app may use on this device and the current state.
 * Browsers only let a site *ask* (they never let it re-prompt once blocked or
 * revoke on its own), so blocked permissions point to the browser settings.
 */

type PermState = "granted" | "denied" | "prompt" | "unknown"

const usePermission = (name: "camera" | "geolocation") => {
    const [state, setState] = useState<PermState>("unknown")

    useEffect(() => {
        let status: PermissionStatus | undefined
        let cancelled = false
        navigator.permissions
            ?.query({ name: name as PermissionName })
            .then((s) => {
                if (cancelled) return
                status = s
                setState(s.state as PermState)
                s.onchange = () => setState(s.state as PermState)
            })
            .catch(() => setState("unknown"))
        return () => {
            cancelled = true
            if (status) status.onchange = null
        }
    }, [name])

    return [state, setState] as const
}

const requestCamera = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true })
    stream.getTracks().forEach((t) => t.stop()) // only asking; don't keep the camera on
}

const requestLocation = () =>
    new Promise<void>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(() => resolve(), reject, { timeout: 15000 })
    )

const STATUS: Record<PermState, { label: string; className: string }> = {
    granted: { label: "Allowed", className: "bg-success/15 text-success" },
    denied: { label: "Blocked", className: "bg-danger/10 text-danger" },
    prompt: { label: "Not set", className: "bg-pale text-text/70" },
    unknown: { label: "Ask when needed", className: "bg-pale text-text/70" },
}

const PermissionRow = ({ icon, title, body, name, request }: {
    icon: ReactNode
    title: string
    body: string
    name: "camera" | "geolocation"
    request: () => Promise<void>
}) => {
    const [state, setState] = usePermission(name)
    const [busy, setBusy] = useState(false)

    const allow = async () => {
        setBusy(true)
        try {
            await request()
            setState("granted")
        } catch {
            setState("denied")
        } finally {
            setBusy(false)
        }
    }

    const s = STATUS[state]

    return (
        <div className="flex flex-col gap-3 rounded-xl bg-pale p-4 md:flex-row md:items-center md:gap-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper text-primary">{icon}</span>
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <p className="font-medium">{title}</p>
                    <span data-round className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>{s.label}</span>
                </div>
                <p className="mt-0.5 text-sm text-text/60">{body}</p>
                {state === "denied" && (
                    <p className="mt-2 text-sm text-text/70">
                        Blocked for this site. To allow it, open your browser's site settings (the lock icon next to
                        the address) or your phone's settings for this app.
                    </p>
                )}
            </div>
            {(state === "prompt" || state === "unknown") && (
                <button onClick={allow} disabled={busy} className="btn h-10 shrink-0 rounded-full bg-primary px-5 text-white disabled:opacity-60">
                    {busy ? "Asking…" : "Allow"}
                </button>
            )}
        </div>
    )
}

const Permissions = () => (
    <div className="flex flex-col">
        <Header back title="App permissions" />
        <div className="flex flex-col gap-3 px-4 py-4 md:p-0">
            <p className="text-sm text-text/60">
                What My Broker can use on this device. We only ask when a feature needs it.
            </p>
            <PermissionRow
                name="camera"
                icon={<Lineicons icon={Camera1Solid} size={22} />}
                title="Camera"
                body="Take photos of a property when listing it, and for ID verification."
                request={requestCamera}
            />
            <PermissionRow
                name="geolocation"
                icon={<Lineicons icon={MapMarker1Solid} size={22} />}
                title="Location"
                body="Find rentals near you and pin your listing on the map."
                request={requestLocation}
            />
        </div>
    </div>
)

export default Permissions
