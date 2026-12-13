import { ReactNode } from "react"
import { useNavigate } from "react-router"
import LogoIcon from "../../assets/app-icon.webp"
import Logo from "./Logo"
import { useIsDesktop } from "../../hooks/media"

/*
 * Shared frame for the auth screens.
 *   - phones:  the original plain layout (logo + brand on the normal
 *              background, no photo, no blur)
 *   - desktop: full-bleed photo, a dark scrim, a headline on the left and a
 *              "liquid glass" card holding the form on the right
 *
 * The screens use theme colours (text-text, bg-text/10 ...) rather than white.
 * On desktop `.glass-scope` (index.css) re-maps those to white-on-glass, so the
 * same markup reads correctly on both.
 */

const BG = "https://images.pexels.com/photos/12402965/pexels-photo-12402965.jpeg?auto=compress&cs=tinysrgb&w=2400"

interface Props {
    children: ReactNode
}

/* Photo + scrim shared by the desktop auth screens and the legal pages */
export const AuthBackdrop = ({ strong }: { strong?: boolean }) => (
    <>
        {/* if the photo fails (offline), the dark backdrop + scrim still carry the design */}
        <img src={BG} alt="" onError={(e) => { e.currentTarget.style.display = "none" }} className="absolute inset-0 h-full w-full object-cover" />
        {/* scrim: keeps white text above 4.5:1 over the bright sky */}
        <div className={strong ? "absolute inset-0 bg-black/60" : "absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/55"} />
    </>
)

const AuthShell = ({ children }: Props) => {
    const navigate = useNavigate()
    const isDesktop = useIsDesktop()

    // phones: unchanged plain look
    if (!isDesktop) {
        return (
            <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-4 bg-paper p-4">
                <Logo className="h-20 w-20" />
                <h3 className="black-ops-one-regular -mt-2 text-xl font-bold">My Broker</h3>
                <div className="flex w-full flex-col items-center gap-4">{children}</div>
            </div>
        )
    }

    return (
        <div className="glass-scope relative isolate h-dvh w-full overflow-hidden bg-[#0b1220]">
            <AuthBackdrop />

            <div className="relative z-10 flex h-full flex-row">

                {/* brand + headline */}
                <div className="flex flex-1 flex-col justify-between p-12 lg:p-16">
                    <button onClick={() => navigate("/")} className="flex items-center gap-3 self-start active:opacity-100">
                        <img src={LogoIcon} alt="" className="h-11 w-11 rounded-xl" />
                        <span className="black-ops-one-regular text-xl text-white">My Broker</span>
                    </button>

                    <div className="max-w-xl">
                        <h1 className="text-5xl font-semibold leading-[1.1] tracking-tight text-white lg:text-6xl">
                            Find a place that feels like home.
                        </h1>
                        <p className="mt-5 max-w-md text-lg leading-relaxed text-white/80">
                            Browse rentals, chat directly with owners and agents, and keep a shortlist of the places you love.
                        </p>
                    </div>

                    <p className="text-sm text-white/60">&copy; {new Date().getFullYear()} My Broker</p>
                </div>

                {/* glass card */}
                <div className="flex w-[32rem] items-center justify-center p-12 lg:w-[36rem]">
                    <div className="liquid-glass flex max-h-full w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-[2rem] p-9 text-white">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AuthShell

/*
 * Shared button styles. Phones: the app's normal buttons. Desktop: the glass
 * versions (solid white primary, translucent secondary).
 */
export const glassPrimary = "btn w-full rounded-full bg-primary text-white md:bg-white md:font-medium md:text-[#0b1220] md:hover:bg-white/90"
export const glassSecondary = "btn w-full rounded-full border border-text/20 bg-transparent text-text md:border-white/10 md:bg-white/10 md:text-white md:hover:bg-white/20"
export const glassLink = "text-text/60 underline-offset-4 hover:underline md:text-white/75 md:hover:text-white"
