import { ReactNode } from "react"
import { useNavigate } from "react-router"
import LogoIcon from "../../assets/app-icon.webp"

/*
 * Shared frame for the auth screens: full-bleed photo, a dark scrim for
 * contrast and a "liquid glass" card holding the form.
 *   - phones:  brand at the top, glass card anchored to the bottom
 *   - desktop: headline over the photo on the left, glass card on the right
 *
 * `.glass-scope` (index.css) re-maps the theme colours to white-on-glass so the
 * existing inputs (phone field, pin pad) stay readable in light and dark mode.
 */

const BG = "https://images.pexels.com/photos/12402965/pexels-photo-12402965.jpeg?auto=compress&cs=tinysrgb&w=2400"

interface Props {
    children: ReactNode
}

/* Photo + scrim shared by the auth screens and the legal pages */
export const AuthBackdrop = ({ strong }: { strong?: boolean }) => (
    <>
        {/* if the photo fails (offline), the dark backdrop + scrim still carry the design */}
        <img src={BG} alt="" onError={(e) => { e.currentTarget.style.display = "none" }} className="absolute inset-0 h-full w-full object-cover" />
        {/* scrim: keeps white text above 4.5:1 over the bright sky */}
        <div
            className={strong
                ? "absolute inset-0 bg-black/60"
                : "absolute inset-0 bg-gradient-to-b from-black/45 via-black/30 to-black/75 md:bg-gradient-to-r md:from-black/75 md:via-black/45 md:to-black/55"}
        />
    </>
)

const AuthShell = ({ children }: Props) => {
    const navigate = useNavigate()

    return (
        <div className="glass-scope relative isolate h-dvh w-full overflow-hidden bg-[#0b1220]">
            <AuthBackdrop />

            <div className="relative z-10 flex h-full flex-col md:flex-row">

                {/* brand + headline */}
                <div className="flex shrink-0 flex-col justify-between p-6 md:flex-1 md:p-12 lg:p-16">
                    <button onClick={() => navigate("/")} className="flex items-center gap-3 self-start active:opacity-100">
                        <img src={LogoIcon} alt="" className="h-11 w-11 rounded-xl shadow-lg" />
                        <span className="black-ops-one-regular text-xl text-white">My Broker</span>
                    </button>

                    <div className="hidden max-w-xl md:block">
                        <h1 className="text-5xl font-semibold leading-[1.1] tracking-tight text-white lg:text-6xl">
                            Find a place that feels like home.
                        </h1>
                        <p className="mt-5 max-w-md text-lg leading-relaxed text-white/80">
                            Browse rentals, chat directly with owners and agents, and keep a shortlist of the places you love.
                        </p>
                    </div>

                    <p className="hidden text-sm text-white/60 md:block">
                        &copy; {new Date().getFullYear()} My Broker
                    </p>
                </div>

                {/* glass card */}
                <div className="flex min-h-0 flex-1 items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:w-[32rem] md:flex-none md:items-center md:p-12 lg:w-[36rem]">
                    <div className="liquid-glass flex max-h-full w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-[2rem] p-6 text-white md:p-9">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AuthShell

/* Shared button styles for use inside the glass card */
export const glassPrimary = "btn w-full rounded-full bg-white text-[#0b1220] font-medium shadow-lg hover:bg-white/90"
export const glassSecondary = "btn w-full rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20"
export const glassLink = "text-white/75 underline-offset-4 hover:text-white hover:underline"
