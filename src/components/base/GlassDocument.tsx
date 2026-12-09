import { ReactNode } from "react"
import { useLocation, useNavigate } from "react-router"
import { ArrowLeftIcon } from "@heroicons/react/20/solid"
import LogoIcon from "../../assets/app-icon.webp"
import { AuthBackdrop, glassPrimary } from "./AuthShell"
import Header from "../pages/tabs/Header"
import { useIsDesktop } from "../../hooks/media"

/*
 * Long-form documents (terms, privacy policy) in the same look as the auth
 * screens: the photo backdrop with a large glass panel holding a fixed
 * header, a scrolling body and a "Done" action.
 */

interface Props {
    title: string
    intro?: ReactNode
    updated?: string
    children: ReactNode
}

const GlassDocument = ({ title, intro, updated, children }: Props) => {
    const navigate = useNavigate()
    const location = useLocation()

    // opened directly (shared link / new tab): there is no page to go back to
    const goBack = () => (location.key === "default" ? navigate("/auth", { replace: true }) : navigate(-1))
    const isDesktop = useIsDesktop()

    // phones: the original plain document page (no photo, no glass)
    if (!isDesktop) {
        return (
            // the app locks page scroll (screens scroll in their own container), so this one scrolls itself
            <div className="relative h-dvh w-full overflow-y-auto overscroll-contain">
                <Header back title={title} />
                <div className="mx-auto max-w-2xl px-4 pb-24">
                    <div className="flex flex-col items-center gap-3 py-8 text-center">
                        <h1 className="text-2xl font-semibold">{title}</h1>
                        {intro && <p className="max-w-[85%] text-sm leading-6 text-text/60">{intro}</p>}
                        {updated && <span className="text-xs text-text/40">Last updated: {updated}</span>}
                    </div>
                    {children}
                    <p className="mt-8 text-center text-xs leading-6 text-text/40">
                        This document is a general summary and does not replace independent legal advice.
                    </p>
                </div>
                <div className="fixed bottom-0 left-0 w-full border-t border-pale bg-paper/98 px-4 py-4 backdrop-blur">
                    <button onClick={goBack} className="btn w-full rounded-full bg-primary text-white">Done</button>
                </div>
            </div>
        )
    }

    return (
        <div className="glass-scope relative isolate h-dvh w-full overflow-hidden bg-[#0b1220]">
            <AuthBackdrop strong />

            <div className="relative z-10 flex h-full justify-center p-3 md:p-10">
                <article className="liquid-glass liquid-glass--solid flex min-h-0 w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] text-text">

                    {/* header */}
                    <header className="flex shrink-0 items-center justify-between border-b border-text/15 px-4 py-3 md:px-8 md:py-4">
                        <button onClick={goBack} className="-ml-2 flex items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-text/10">
                            <ArrowLeftIcon className="h-5 w-5" />
                            Back
                        </button>
                        <div className="flex items-center gap-2">
                            <img src={LogoIcon} alt="" className="h-8 w-8 rounded-lg" />
                            <span className="black-ops-one-regular hidden sm:inline">My Broker</span>
                        </div>
                    </header>

                    {/* body */}
                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-8 md:px-12 md:py-12">
                        <div className="mb-8 border-b border-text/15 pb-8">
                            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
                            {intro && <p className="mt-3 max-w-2xl leading-relaxed text-text/80">{intro}</p>}
                            {updated && <p className="mt-4 text-sm text-text/60">Last updated: {updated}</p>}
                        </div>

                        {children}

                        <p className="mt-10 text-center text-xs leading-6 text-text/60">
                            This document is a general summary and does not replace independent legal advice.
                        </p>
                    </div>

                    {/* action */}
                    <footer className="flex shrink-0 justify-end border-t border-text/15 px-4 py-3 md:px-8 md:py-4">
                        <button onClick={goBack} className={`${glassPrimary} md:w-48`}>Done</button>
                    </footer>
                </article>
            </div>
        </div>
    )
}

export default GlassDocument

/* ---------- content helpers shared by the legal pages ---------- */

export const DocSection = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="border-b border-text/10 py-6 last:border-b-0">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="mt-2 leading-7 text-text/80">{children}</div>
    </section>
)

export const DocList = ({ items }: { items: string[] }) => (
    <ul className="mt-2 list-inside list-disc space-y-1 text-sm leading-7 text-text/80">
        {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
)

export const DocLabel = ({ children }: { children: ReactNode }) => (
    <p className="mb-1 mt-4 text-sm font-medium text-text first:mt-0">{children}</p>
)
