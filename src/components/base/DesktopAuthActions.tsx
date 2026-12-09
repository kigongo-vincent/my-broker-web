import { useNavigate } from "react-router"
import { useUserStore } from "../../store/auth"
import { loginUrl } from "../../utils/authRedirect"

/*
 * "Log in" / "Sign up" for the desktop header. Hidden on phones (they use the
 * mobile header + login prompts) and once the person is signed in (the
 * sidebar then shows their profile instead).
 */
const DesktopAuthActions = ({ className = "" }: { className?: string }) => {
    const navigate = useNavigate()
    const { token } = useUserStore()

    if (token !== "") return null

    return (
        <div className={`hidden md:flex shrink-0 items-center gap-2 ${className}`}>
            <button
                onClick={() => navigate(loginUrl())}
                className="h-10 rounded-full px-4 font-medium text-text hover:bg-pale"
            >
                Log in
            </button>
            <button
                onClick={() => navigate(loginUrl())}
                className="h-10 rounded-full bg-primary px-5 font-medium text-white shadow-sm hover:opacity-90"
            >
                Sign up
            </button>
        </div>
    )
}

export default DesktopAuthActions
