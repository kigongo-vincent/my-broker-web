import { ReactNode } from "react"
import { useUserStore } from "../../store/auth"
import { Navigate, useLocation } from "react-router"

export interface Props {
    children: ReactNode
}

const AuthProtector = ({ children }: Props) => {

    const { token } = useUserStore()
    const location = useLocation()
    if (token == "") {
        const back = encodeURIComponent(location.pathname + location.search)
        return <Navigate to={`/auth?redirect=${back}`} replace />
    }

    return children
}

export default AuthProtector