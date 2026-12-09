import { ReactNode } from "react"
import { useLocation, useNavigate } from "react-router"
import { ArrowLeftIcon } from "@heroicons/react/20/solid"
import LogoIcon from "../../assets/app-icon.webp"
import { AuthBackdrop, glassPrimary } from "./AuthShell"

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

    return (
        <div className="glass-scope relative isolate h-dvh w-full overflow-hidden bg-[#0b1220]">
            <AuthBackdrop strong />

            <div className="relative z-10 flex h-full justify-center p-3 md:p-10">
                <article className="liquid-glass liquid-glass--solid flex min-h-0 w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] text-white">

                    {/* header */}
                    <header className="flex shrink-0 items-center justify-between border-b border-white/15 px-4 py-3 md:px-8 md:py-4">
                        <button onClick={goBack} className="-ml-2 flex items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-white/10">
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
                        <div className="mb-8 border-b border-white/15 pb-8">
                            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
                            {intro && <p className="mt-3 max-w-2xl leading-relaxed text-white/80">{intro}</p>}
                            {updated && <p className="mt-4 text-sm text-white/60">Last updated: {updated}</p>}
                        </div>

                        {children}

                        <p className="mt-10 text-center text-xs leading-6 text-white/60">
                            This document is a general summary and does not replace independent legal advice.
                        </p>
                    </div>

                    {/* action */}
                    <footer className="flex shrink-0 justify-end border-t border-white/15 px-4 py-3 md:px-8 md:py-4">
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
    <section className="border-b border-white/10 py-6 last:border-b-0">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="mt-2 leading-7 text-white/80">{children}</div>
    </section>
)

export const DocList = ({ items }: { items: string[] }) => (
    <ul className="mt-2 list-inside list-disc space-y-1 text-sm leading-7 text-white/80">
        {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
)

export const DocLabel = ({ children }: { children: ReactNode }) => (
    <p className="mb-1 mt-4 text-sm font-medium text-white first:mt-0">{children}</p>
)
