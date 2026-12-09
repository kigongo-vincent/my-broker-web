import { Route, Routes } from "react-router"
import AuthSplash from "../pages/auth/Index"
import PhoneAuth from "../pages/auth/PhoneAuth"
import NotFound from "../pages/NotFound"
import Google from "../pages/auth/Google"
import { useEffect } from "react"
import { captureRedirectParam } from "../utils/authRedirect"

const Auth = () => {
    // deep links / AuthProtector send ?redirect=<path>; keep it across steps
    useEffect(() => { captureRedirectParam() }, [])
    return (
        <Routes>
            <Route path="/" Component={AuthSplash} />
            <Route path="/phone" Component={PhoneAuth} />
            <Route path="/google" Component={Google} />
            <Route path="/*" Component={NotFound} />

        </Routes>
    )
}

export default Auth