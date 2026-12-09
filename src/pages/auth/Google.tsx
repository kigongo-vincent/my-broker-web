import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { GoogleMark } from "./Index";
import { Post } from "../../../api";
import { UserI, useUserStore } from "../../store/auth";
import { useNavigate } from "react-router";
import AuthShell, { glassSecondary } from "../../components/base/AuthShell";
import { finishLogin } from "../../utils/authRedirect";
import { isExpectedState, sendResultToMainWindow } from "../../utils/googleAuth";

interface GoogleRequest {
    code: string | undefined | null
    state: string | number | undefined | null
}

interface GoogleAuthResponse {
    token: string;
    user: UserI; // replace with your User type
}

const Google = () => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const error = params.get("error");
    const { login } = useUserStore()
    const navigate = useNavigate()
    const { mutate, isPending, isError, isSuccess } = useMutation({
        mutationFn: (body: GoogleRequest) =>
            Post<GoogleRequest, GoogleAuthResponse>("users/auth/google/callback", body),
        onSuccess: (res) => {
            // saveAuthToken(res.data.token);
            // saveUser(res.data.user);
            login(res.data)
            finishLogin(navigate, res.data?.user?.ID);
        },
        onError: (err) => {
            console.log("google auth failed:", err);
        },
    });

    // desktop popup: this page only relays the result and closes
    const [handedOff, setHandedOff] = useState(false)
    const [stateMismatch, setStateMismatch] = useState(false)

    useEffect(() => {
        if (sendResultToMainWindow({ code, state, error })) {
            setHandedOff(true)
            window.close()
            return
        }
        if (error) {
            console.log(`error: ${error}`);
            return;
        }
        if (!code) return;
        // only accept a code from the sign-in this browser started (CSRF guard)
        if (!isExpectedState(state)) {
            setStateMismatch(true);
            return;
        }

        mutate({ code, state });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // intentionally run once - code/state come from the URL, not props/state

    return (
        <AuthShell>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg">
                <div className="scale-150"><GoogleMark /></div>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight">{handedOff ? "You're signed in" : "Signing in with Google"}</h2>
            <p className="text-center text-white/75" role="status">
                {handedOff && "You can close this window and return to My Broker."}
                {!handedOff && isPending && "Google sign-in in progress..."}
                {isError && "Something went wrong, please try again."}
                {isSuccess && "Success, redirecting..."}
                {stateMismatch && "That sign-in link has expired. Please start again."}
                {!handedOff && !stateMismatch && !isPending && !isError && !isSuccess && (error ? "Google sign-in was cancelled." : "Waiting for Google...")}
            </p>
            <button onClick={() => navigate("/auth")} className={`${glassSecondary} mt-2`}>
                Back to sign in
            </button>
        </AuthShell>
    )
}

export default Google