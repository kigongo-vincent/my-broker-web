import { useEffect, useState } from "react"
import AppRouter from "./routes/Index"
import { useAppStore } from "./store/app"
import Sheet from "./components/base/Sheet"
import SmoothScrollProvider from "./utils/scroll"
import { useLocation, useNavigate } from "react-router"
import Modal from "./components/base/Modal"
import InstallSheet from "./components/base/Installsheet"
import { useQuery } from "@tanstack/react-query"
import { Get } from "../api"
import { useUserStore } from "./store/auth"
import Lineicons from "@lineiconshq/react-lineicons"
import { CloudCheckCircleSolid } from "@lineiconshq/free-icons"
import { useGlobalKeyboardDismiss } from "./hooks/input"
import DesktopSidebar from "./components/base/DesktopSidebar"
import { loginUrl } from "./utils/authRedirect"

// Full-screen pages with their own photo backdrop (no sidebar)
const isStandalonePage = (path: string) =>
  path.startsWith("/auth") || path.startsWith("/terms") || path.startsWith("/privacy-policy")

// How wide the page area may grow on desktop, per route
const WIDE_PATHS = ["/tabs/user/favourites", "/search", "/profile"]
const pageWidth = (path: string): "full" | "wide" | "medium" | "narrow" => {
  if (path.startsWith("/map") || isStandalonePage(path)) return "full"
  if (path === "/" || path === "/tabs/user" || path === "/tabs/user/") return "wide"
  if (WIDE_PATHS.some((p) => path.startsWith(p))) return "wide"
  if (path.startsWith("/post")) return "wide"
  return "narrow"
}

export const RModal = () => {
  const { RootBottomContent, setRootBottomContent } = useAppStore()
  const navigate = useNavigate()
  return (
    <Sheet open={Boolean(RootBottomContent?.title)} onDismiss={() => setRootBottomContent(undefined)} className="z-000">
      <div className="py-6 px-4  flex justify-around  flex-col gap-4">
        <p className="text-lg font-semibold">{RootBottomContent?.title}</p>
        <p className="text-text/60 -mt-3">{RootBottomContent?.body}</p>
        <button onClick={() => { const intent = RootBottomContent?.intent; setRootBottomContent(undefined); navigate(loginUrl(intent)) }} className="btn outline-0 bg-primary text-white w-full rounded-full">{RootBottomContent?.action?.title}</button>
      </div>
    </Sheet>
  )
}

const App = () => {
  useGlobalKeyboardDismiss()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const {
    error, setFavouritesCount, setCompleteOnBoarding, setError,
    success, setSuccess, completeOnBoarding, RootBottomContent,
  } = useAppStore()
  const { token } = useUserStore()

  // "intent" -> "Are you looking for a rental?"
  // "upload"  -> "Would you like to upload a listing instead?"
  const [stage, setStage] = useState<"intent" | "upload">("intent")

  // This forces the page to jump to the top left instantly on every route change
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    })
  }, [pathname])

  const { data } = useQuery({
    queryKey: ["favourites-count"],
    queryFn: () => token == "" ? null : Get<{ count: number }>("posts/favourites")
  })

  useEffect(() => {
    setFavouritesCount(Number(data?.data?.count))
  }, [data])

  const handleLookingForRental = () => {
    setCompleteOnBoarding?.(true)
    navigate("/chat-filter")
  }

  const handleNotInterested = () => {
    setStage("upload")
  }

  const handleWantsToUpload = () => {
    setCompleteOnBoarding?.(true)
    navigate("/upload")
  }

  const handleNoUpload = () => {
    setCompleteOnBoarding?.(true)
  }

  // onboarding sheet visibility (single source of truth)
  // waits until the person has left the sign-in / setup screens
  const showOnboarding = !completeOnBoarding && token != "" && !isStandalonePage(pathname)

  // only show the install sheet when no other sheet is on screen
  const installEnabled = !showOnboarding && !RootBottomContent?.title

  return (
    <>
      {/* app shell: full screen on phones; sidebar + page area on desktop */}
      <div className="app-shell">
        {!isStandalonePage(pathname) && <DesktopSidebar />}

        <div className="app-main">
        <div className="app-page" data-width={pageWidth(pathname)}>
        <SmoothScrollProvider >
          <AppRouter />
        </SmoothScrollProvider>

        {/* root modal  */}
        <RModal />

        {/* error modal  */}
        <Modal actions={<button onClick={() => setError({ body: "" })} className="btn bg-pale">ok</button>} open={Boolean(error?.body)} onClose={() => setError({ body: "" })}>
          <h3 className="text-xl font-semibold text-danger">{error?.title || "Error"}</h3>
          <p className="text-text/70">{error?.body}</p>
        </Modal>

        {/* success modal  */}
        <Modal actions={<button onClick={() => setSuccess({ body: "" })} className="btn bg-primary">ok</button>} open={Boolean(success?.body)} onClose={() => setSuccess({ body: "" })}>

          <div className="flex items-center gap-1 text-success">
            <Lineicons icon={CloudCheckCircleSolid} />
            <h3 className="text-xl font-semibold text-success">{success?.title || "success"}</h3>
          </div>

          <p className="text-text/70 mt-2">{success?.body}</p>
        </Modal>
        </div>
        </div>
      </div>

      {/* onboarding intent sheet */}
      <Sheet
        open={showOnboarding}
        onDismiss={() => { }}
        dismissible={false}
      >
        {stage === "intent" ? (
          <div className="py-6 px-4 min-h-[26vh] text-center flex justify-around flex-col gap-4">
            <h3 className="text-xl font-semibold">Are you looking for a rental?</h3>
            <p className="text-text/60 leading-7"></p>
            <button onClick={handleLookingForRental} className="btn outline-0 bg-primary text-white w-full rounded-full">Yes, find a rental</button>
            <button onClick={handleNotInterested} className="btn outline-0 bg-pale w-full rounded-full">Not interested</button>
          </div>
        ) : (
          <div className="py-6 px-4 min-h-[26vh] flex justify-around flex-col gap-4">
            <h3 className="text-xl font-semibold">Would you like to upload a listing instead?</h3>
            <p className="text-text/60 leading-7"></p>
            <button onClick={handleWantsToUpload} className="btn outline-0 bg-primary text-white w-full rounded-full">Yes, upload a listing</button>
            <button onClick={handleNoUpload} className="btn outline-0 bg-pale w-full rounded-full">No thanks</button>
          </div>
        )}
      </Sheet>

      {/* install sheet (shown after onboarding, only if not installed) */}
      <InstallSheet enabled={installEnabled} />
    </>
  )
}

export default App