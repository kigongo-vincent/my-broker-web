import { ReactNode, useState } from "react"
import { useInstall, isIOS } from "./install"
import Sheet from "../components/base/Sheet"

/*
 * "Install app" as a settings item. What it does depends on the device:
 *  - already installed            -> says so (no action)
 *  - browser offers the prompt    -> shows the native install prompt
 *  - iPhone / iPad (Safari)       -> explains Share -> Add to Home Screen
 *  - anything else                -> explains the browser's own install option
 */
export const useInstallItem = () => {
    const { installed, canPrompt, install } = useInstall()
    const [help, setHelp] = useState(false)

    const caption = installed
        ? "Installed on this device"
        : canPrompt
            ? "Add My Broker to your home screen or desktop"
            : "See how to add My Broker to this device"

    const onPress = async () => {
        if (installed) return
        if (canPrompt) {
            await install()
            return
        }
        setHelp(true)
    }

    const ios = typeof navigator !== "undefined" && isIOS()

    const sheet: ReactNode = (
        <Sheet open={help} onDismiss={() => setHelp(false)}>
            <div className="flex flex-col gap-3 px-2 pb-8 pt-12">
                <p className="text-xl font-semibold">Install My Broker</p>
                {ios ? (
                    <p className="text-text/70">
                        In Safari, tap the <strong>Share</strong> button, then choose <strong>Add to Home Screen</strong>.
                    </p>
                ) : (
                    <p className="text-text/70">
                        Use your browser's install option: the <strong>install icon</strong> at the end of the address bar
                        (Chrome, Edge), or the browser menu → <strong>Install app</strong> / <strong>Add to Home screen</strong>.
                    </p>
                )}
                <button onClick={() => setHelp(false)} className="btn mt-2 w-full rounded-full bg-primary text-white">Got it</button>
            </div>
        </Sheet>
    )

    return { title: "Install app", caption, installed, onPress, sheet }
}
