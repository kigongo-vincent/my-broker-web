import { FormEvent, ReactNode, useState } from "react"
import { useNavigate } from "react-router"
import { ArrowLeftIcon, CheckIcon, HomeModernIcon, BriefcaseIcon } from "@heroicons/react/20/solid"
import { Post, Put } from "../../../api/index"
import { BrokerDetails, UserI, useUserStore } from "../../store/auth"
import Loader from "../../components/base/Loader"
import PhotoUpload from "../../components/base/PhotoUpload"
import PhoneInput from "../../components/base/Phone"
import { PinInput } from "../../components/base/PinCode"
import AuthShell, { glassLink, glassPrimary, glassSecondary } from "../../components/base/AuthShell"
import { finishLogin } from "../../utils/authRedirect"

/*
 * Phone sign in / sign up as one step-by-step flow inside the glass card,
 * the same on phones and desktop. Every step has Back, errors show inline,
 * and nothing opens on top of the card (no drawers or stacked sheets).
 *
 *   new number:  phone -> confirm-signup -> pin-create -> pin-confirm -> terms
 *                -> name -> email -> account-type -> [broker] -> privacy -> photo
 *   returning:   phone -> pin-enter -> (setup steps if the profile is incomplete)
 *
 * Finishing (or "Skip for now") returns the person to where they were before
 * logging in (utils/authRedirect).
 */

interface PhoneAuthRequest {
    phone: string
    code?: string
    pinCode?: string
    step: number
}

interface AuthSuccessI { token: string, user: UserI }

type Step =
    | "phone" | "confirm-signup" | "pin-create" | "pin-confirm" | "pin-enter" | "terms"
    | "name" | "email" | "account-type" | "broker" | "privacy" | "photo"

const glassInput = "h-14 w-full rounded-2xl border border-text/20 bg-text/10 px-5 text-text outline-none transition placeholder:text-text/55 focus:border-text/60 focus:bg-text/15"

/* ---------------- small building blocks ---------------- */

const StepHeader = ({ title, caption }: { title: string; caption?: ReactNode }) => (
    <div className="w-full text-center">
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        {caption && <p className="mx-auto mt-2 max-w-xs text-text/75">{caption}</p>}
    </div>
)

const ErrorNote = ({ message }: { message: string }) =>
    message ? (
        <p role="alert" className="w-full rounded-xl bg-danger/10 px-4 py-3 text-center text-sm text-danger md:bg-red-500/25 md:text-text">
            {message}
        </p>
    ) : null

const SETUP_STEPS: Step[] = ["name", "email", "account-type", "broker", "privacy", "photo"]

const PhoneAuth = () => {
    const navigate = useNavigate()
    const { login, setUser } = useUserStore()

    const [step, setStep] = useState<Step>("phone")
    const [phone, setPhone] = useState("")
    const [pin1, setPin1] = useState("")
    const [pin2, setPin2] = useState("")
    const [signupData, setSignupData] = useState<AuthSuccessI | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    // account setup
    const [userId, setUserId] = useState<number | undefined>()
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [photo, setPhoto] = useState("")
    const [isBroker, setIsBroker] = useState(false)
    const [fees, setFees] = useState("")
    const [bio, setBio] = useState("")
    const [hideContact, setHideContact] = useState(false)

    const go = (next: Step) => {
        setError("")
        setStep(next)
    }

    /* ---------------- back navigation (explicit, so it never lands on a dead step) ---------------- */
    const backFrom: Partial<Record<Step, Step>> = {
        "confirm-signup": "phone",
        "pin-create": "confirm-signup",
        "pin-confirm": "pin-create",
        "pin-enter": "phone",
        "terms": "pin-confirm",
        "email": "name",
        "account-type": "email",
        "broker": "account-type",
        "privacy": isBroker ? "broker" : "account-type",
        "photo": "privacy",
    }
    const back = backFrom[step]

    /* ---------------- actions ---------------- */

    const submitPhone = async (e?: FormEvent) => {
        e?.preventDefault()
        if (!phone) {
            setError("Please enter your phone number.")
            return
        }
        setLoading(true)
        setError("")
        try {
            const { status, msg } = await Post<PhoneAuthRequest, { token: string }>("users/phone", { phone, step: 1 })
            if (status == 202) go("confirm-signup") // number not registered yet
            else if (status == 200) go("pin-enter")
            else setError(msg || "We couldn't check that number. Please try again.")
        } catch {
            setError("We couldn't reach the server. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    // after login: finish setup if the profile is incomplete, otherwise go back to where they were
    const afterLogin = (data: AuthSuccessI) => {
        login(data)
        setUserId(data.user?.ID)
        if (!data.user?.completeSetup) {
            setName(data.user?.name || "")
            setEmail(data.user?.email || "")
            setPhoto(data.user?.photo || "")
            go("name")
            return
        }
        finishLogin(navigate, data.user?.ID)
    }

    const continuePinCreate = () => {
        if (pin1.length < 4) {
            setError("Please enter all 4 digits.")
            return
        }
        go("pin-confirm")
    }

    const continuePinConfirm = async () => {
        if (pin2.length < 4) {
            setError("Please re-enter all 4 digits.")
            return
        }
        if (pin1 !== pin2) {
            setPin1("")
            setPin2("")
            setStep("pin-create")
            setError("Those pins didn't match. Please create your pin again.")
            return
        }
        // account already created (came back from the terms step): don't create it twice
        if (signupData) {
            go("terms")
            return
        }
        setLoading(true)
        setError("")
        try {
            const { status, msg, data } = await Post<PhoneAuthRequest, AuthSuccessI>("users/phone", { phone, step: 2, pinCode: pin1 })
            if (status != 200) {
                setError(msg || "We couldn't create your account. Please try again.")
                return
            }
            setSignupData(data)
            go("terms")
        } catch {
            setError("We couldn't reach the server. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    const submitPin = async () => {
        if (pin1.length < 4) {
            setError("Please enter all 4 digits of your pin.")
            return
        }
        setLoading(true)
        setError("")
        try {
            const { status, data, msg } = await Post<PhoneAuthRequest, AuthSuccessI>("users/phone", { phone, step: 3, pinCode: pin1 })
            if (status == 200) afterLogin(data)
            else {
                setPin1("")
                setError(msg || "That pin isn't right. Please try again.")
            }
        } catch {
            setError("We couldn't reach the server. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    const agreeToTerms = () => {
        if (signupData) afterLogin(signupData)
    }

    const continueName = () => {
        if (!name.trim()) {
            setError("Please add your name so people know who they're talking to.")
            return
        }
        go("email")
    }

    const chooseAccountType = (broker: boolean) => {
        setIsBroker(broker)
        go(broker ? "broker" : "privacy")
    }

    const saveProfile = async () => {
        setLoading(true)
        setError("")
        try {
            const body = {
                hideContact,
                name: name.trim(),
                email: email.trim(),
                photo: photo.trim(),
                role: isBroker ? "broker" : "user",
                BrokerDetails: { Fee: `UGX ${Number(fees || 0).toLocaleString("en-US")}`, Bio: bio } as BrokerDetails,
            }
            const { data, status, msg } = await Put<unknown, UserI>("me/", body)
            if (status == 200) {
                setUser?.(data)
                finishLogin(navigate, data?.ID ?? userId)
            } else {
                setError(msg || "We couldn't save your profile. Please try again.")
            }
        } catch {
            setError("We couldn't save your profile. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    // signed in already; setup can be finished later from Settings
    const skipSetup = () => finishLogin(navigate, userId)

    /* ---------------- step content ---------------- */

    const setupIndex = SETUP_STEPS.filter((s) => s !== "broker" || isBroker).indexOf(step)
    const setupTotal = isBroker ? 6 : 5
    const inSetup = setupIndex >= 0

    let content: ReactNode = null
    switch (step) {
        case "phone":
            content = <>
                <StepHeader title="Sign in" caption="Continue with your phone number, it's that easy" />
                <form onSubmit={submitPhone} className="mt-2 flex w-full flex-col gap-4">
                    <div className="flex w-full flex-col gap-2">
                        <span className="text-sm font-medium text-text/85">Phone number</span>
                        <PhoneInput value={phone} onChange={setPhone} className="rounded-full" />
                    </div>
                    <ErrorNote message={error} />
                    <button type="submit" className={glassPrimary}>
                        <Loader loading={loading}>Continue</Loader>
                    </button>
                </form>
                <button onClick={() => navigate("/auth")} className={glassSecondary}>Other sign in options</button>
                <button onClick={() => navigate("/tabs/user")} className={glassLink}>Skip to rentals</button>
            </>
            break

        case "confirm-signup":
            content = <>
                <StepHeader title="Create an account?" caption={<><span className="font-medium text-text">{phone}</span> isn't registered yet. Create a free account with it?</>} />
                <div className="mt-2 flex w-full flex-col gap-3">
                    <button onClick={() => go("pin-create")} className={glassPrimary}>Create account</button>
                    <button onClick={() => go("phone")} className={glassSecondary}>Use a different number</button>
                </div>
            </>
            break

        case "pin-create":
            content = <>
                <StepHeader title="Create a pin" caption="You'll use this 4 digit pin every time you sign in" />
                <PinInput key="pin-create" value={pin1} onChange={setPin1} />
                <ErrorNote message={error} />
                <button onClick={continuePinCreate} className={glassPrimary}>Continue</button>
            </>
            break

        case "pin-confirm":
            content = <>
                <StepHeader title="Confirm your pin" caption="Re-enter the same 4 digits" />
                <PinInput key="pin-confirm" value={pin2} onChange={setPin2} />
                <ErrorNote message={error} />
                <button onClick={continuePinConfirm} className={glassPrimary}>
                    <Loader loading={loading}>Confirm</Loader>
                </button>
            </>
            break

        case "pin-enter":
            content = <>
                <StepHeader title="Enter your pin" caption={<>Signing in as <span className="font-medium text-text">{phone}</span></>} />
                <PinInput key="pin-enter" value={pin1} onChange={setPin1} />
                <ErrorNote message={error} />
                <button onClick={submitPin} className={glassPrimary}>
                    <Loader loading={loading}>Sign in</Loader>
                </button>
            </>
            break

        case "terms":
            content = <>
                <StepHeader title="Terms & privacy" caption="Please review before we finish creating your account" />
                <div className="w-full space-y-3 rounded-2xl bg-text/10 p-5 text-sm leading-6 text-text/85">
                    <p>
                        We collect your profile details (name, email, phone, photo) and, if you list a
                        property, its images, location and price. We use them only to run your account,
                        show your listings and connect you with interested renters.
                    </p>
                    <p>
                        You can view, correct or delete your data at any time from Settings, in line with
                        Uganda's Data Protection and Privacy Act, 2019.
                    </p>
                    <p className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
                        <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-medium text-text underline underline-offset-4">Full Terms</a>
                        <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-medium text-text underline underline-offset-4">Privacy Policy</a>
                    </p>
                </div>
                <button onClick={agreeToTerms} className={glassPrimary}>
                    <CheckIcon className="h-5 w-5" />
                    Agree & continue
                </button>
            </>
            break

        case "name":
            content = <>
                <StepHeader title="What's your name?" caption="Shown on your listings and in chats" />
                <input autoFocus value={name} onChange={(e) => setName(e.currentTarget.value)} onKeyDown={(e) => e.key === "Enter" && continueName()} className={glassInput} placeholder="Full name" />
                <ErrorNote message={error} />
                <button onClick={continueName} className={glassPrimary}>Continue</button>
            </>
            break

        case "email":
            content = <>
                <StepHeader title="Your email" caption="Optional. Used for account notices only" />
                <input autoFocus type="email" value={email} onChange={(e) => setEmail(e.currentTarget.value)} onKeyDown={(e) => e.key === "Enter" && go("account-type")} className={glassInput} placeholder="you@example.com" />
                <button onClick={() => go("account-type")} className={glassPrimary}>{email.trim() ? "Continue" : "Skip"}</button>
            </>
            break

        case "account-type":
            content = <>
                <StepHeader title="How will you use My Broker?" />
                <div className="flex w-full flex-col gap-3">
                    {[
                        { broker: false, icon: <HomeModernIcon className="h-6 w-6" />, title: "I'm looking for a place", body: "Browse rentals and contact owners" },
                        { broker: true, icon: <BriefcaseIcon className="h-6 w-6" />, title: "I'm a broker", body: "List properties and get enquiries" },
                    ].map((o) => (
                        <button
                            key={o.title}
                            onClick={() => chooseAccountType(o.broker)}
                            className="flex w-full items-center gap-4 rounded-2xl border border-text/20 bg-text/5 p-4 text-left transition hover:bg-text/15"
                        >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-text/15">{o.icon}</span>
                            <span className="flex flex-col">
                                <span className="font-medium">{o.title}</span>
                                <span className="text-sm text-text/70">{o.body}</span>
                            </span>
                        </button>
                    ))}
                </div>
            </>
            break

        case "broker":
            content = <>
                <StepHeader title="Broker details" caption="Shown on your profile so renters know your terms" />
                <label className="flex w-full flex-col gap-2">
                    <span className="text-sm font-medium text-text/85">Broker fee (UGX)</span>
                    <input inputMode="numeric" value={fees} onChange={(e) => setFees(e.currentTarget.value.replace(/\D/g, ""))} className={glassInput} placeholder="e.g. 50000" />
                </label>
                <label className="flex w-full flex-col gap-2">
                    <span className="text-sm font-medium text-text/85">About your services</span>
                    <textarea rows={4} value={bio} onChange={(e) => setBio(e.currentTarget.value)} className={`${glassInput} h-auto py-4`} placeholder="Areas you cover, how you work…" />
                </label>
                <button onClick={() => go("privacy")} className={glassPrimary}>Continue</button>
            </>
            break

        case "privacy":
            content = <>
                <StepHeader title="Show your phone number?" caption="Let other users see your number on your profile and listings. You can change this later in Settings." />
                <div className="flex w-full flex-col gap-3">
                    <button onClick={() => { setHideContact(false); go("photo") }} className={glassPrimary}>Yes, show it</button>
                    <button onClick={() => { setHideContact(true); go("photo") }} className={glassSecondary}>No, keep it private</button>
                </div>
            </>
            break

        case "photo":
            content = <>
                <StepHeader title="Add a profile photo" caption="Optional, but it helps people trust who they're talking to" />
                <PhotoUpload value={photo} setValue={setPhoto} name={name} />
                <ErrorNote message={error} />
                <button onClick={saveProfile} disabled={loading} className={`${glassPrimary} disabled:opacity-70`}>
                    <Loader loading={loading}>{photo ? "Finish" : "Finish without photo"}</Loader>
                </button>
            </>
            break
    }

    return (
        <AuthShell>
            {/* top row: back + progress (setup) */}
            {(back || inSetup) && (
                <div className="flex w-full items-center justify-between">
                    {back ? (
                        <button onClick={() => go(back)} className="-ml-2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-text/85 hover:bg-text/10 hover:text-text">
                            <ArrowLeftIcon className="h-4 w-4" />
                            Back
                        </button>
                    ) : <span />}
                    {inSetup && (
                        <span className="text-xs font-medium uppercase tracking-wider text-text/60">
                            Account setup · {setupIndex + 1} of {setupTotal}
                        </span>
                    )}
                </div>
            )}

            {inSetup && (
                <div className="flex w-full gap-1.5" aria-hidden="true">
                    {Array.from({ length: setupTotal }, (_, i) => (
                        <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= setupIndex ? "bg-primary md:bg-text" : "bg-text/20"}`} />
                    ))}
                </div>
            )}

            {content}

            {inSetup && (
                <button onClick={skipSetup} className={glassLink}>Skip for now</button>
            )}
        </AuthShell>
    )
}

export default PhoneAuth
