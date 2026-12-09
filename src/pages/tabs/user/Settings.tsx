import { BadgeDecagramPercentSolid, Locked2Solid, PhoneSolid, PowerButtonSolid, TargetUserSolid, } from "@lineiconshq/free-icons"
import Lineicons from "@lineiconshq/react-lineicons"
import { ReactNode, useMemo, useState } from "react"
import FlexRender from "../../../components/base/FlexRender"
import { BaseI, useUserStore, } from "../../../store/auth"
import { Link } from "react-router"
import Sheet from "../../../components/base/Sheet"
import SettingsPane, { SETTINGS_ITEMS } from "../../../components/pages/settings/SettingsPane"
import { useIsDesktop } from "../../../hooks/media"
import { useInstallItem } from "../../../hooks/installItem"
import { Download1Solid, Shield2CheckSolid } from "@lineiconshq/free-icons"


export interface SettingComponentI extends BaseI {
    icon: ReactNode
    title: string
    caption: string
    path?: string
    onPress?: () => void
}

const SettingComponent = (s: SettingComponentI) => {
    return (
        <Link
            to={s?.path ? s?.path : ""}
            onClick={() => s?.onPress?.()}
            className="flex items-center gap-3">
            <span className="h-16 w-16 rounded-xl flex items-center justify-center ">
                {s?.icon}
            </span>
            <div className="flex flex-col  justify-center">
                <p className="font-medium ">{s?.title}</p>
                <p className="text-sm text-text/50">{s?.caption}</p>
            </div>
        </Link>
    )
}

const Settings = () => {

    const [showLogoutModal, setShowlogoutModal] = useState(false)
    const installItem = useInstallItem()

    const settings: SettingComponentI[] = useMemo(() => [
        // {
        //     icon: <Lineicons icon={ColourPalette3Solid} />,
        //     title: "Theme settings",
        //     caption: "modify the appearance",
        //     path: ""
        // },
        {

            ID: 1,
            icon: <Lineicons size={25} icon={TargetUserSolid} />,
            title: "Profile & Account",
            caption: "customize your profile",
            path: "/account"
        },
        {
            ID: 2,
            icon: <Lineicons size={25} icon={BadgeDecagramPercentSolid} />,
            title: "ID verification",
            caption: true ? "your account is verified" : "earn a verification badge on your account",
            path: "/verification"
        },
        {
            ID: 3,
            icon: <Lineicons size={25} icon={PhoneSolid} />,
            title: "Change phone number",
            caption: "Transfer account to another phone number",
            path: "/phone"
        },
        // {
        //     ID: 4,
        //     icon: <Lineicons size={25} icon={Envelope1Solid} />,
        //     title: "Change Email",
        //     caption: "Transfer account to another email",
        //     path: ""
        // },
        {
            ID: 5,
            icon: <Lineicons size={25} icon={Locked2Solid} />,
            title: "Privacy",
            caption: "define what people can see about you",
            path: "/privacy"
        },
        {
            ID: 7,
            icon: <Lineicons size={25} icon={Shield2CheckSolid} />,
            title: "App permissions",
            caption: "Camera and location access",
            path: "/permissions"
        },
        {
            ID: 8,
            icon: <Lineicons size={25} icon={Download1Solid} />,
            title: installItem.title,
            caption: installItem.caption,
            path: "",
            onPress: installItem.onPress
        },
        {
            ID: 6,
            icon: <Lineicons size={25} icon={PowerButtonSolid} />,
            title: "Logout",
            caption: "logout from platform",
            path: "",
            onPress: () => setShowlogoutModal(true)

        },

        // eslint-disable-next-line react-hooks/exhaustive-deps
    ], [installItem.caption, installItem.installed])

    const { logout } = useUserStore()
    const isDesktop = useIsDesktop()

    // desktop: settings list on the left, an overview on the right
    if (isDesktop) {
        return (
            <SettingsPane title="Settings overview">
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {SETTINGS_ITEMS.map((item) => (
                        <Link key={item.path} to={item.path} className="flex items-start gap-4 rounded-2xl bg-pale p-5 transition-colors hover:bg-text/5">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper text-primary">
                                <Lineicons icon={item.icon} size={22} />
                            </span>
                            <span>
                                <span className="block font-semibold">{item.title}</span>
                                <span className="mt-1 block text-sm text-text/60">{item.caption}</span>
                            </span>
                        </Link>
                    ))}
                </div>
            </SettingsPane>
        )
    }

    return (
        <div className="">
            <div className="h-24 md:hidden"></div>
            <FlexRender className="gap-2  bg-pale py-6 rounded-xl" items={settings} render={(item, index) => <SettingComponent {...item} key={index} />} />

            {installItem.sheet}

            {/* logout  */}
            <Sheet open={showLogoutModal} onDismiss={() => setShowlogoutModal(false)}>

                <div className="py-6 px-4">
                    <p className="text-xl flex items-center  mb-1 gap-2 font-semibold">
                        Logout confirmation</p>
                    <p className="text-text/70">
                        Are you sure you want to logout</p>
                    <div className="flex mt-4 gap-2"><button onClick={() => setShowlogoutModal(false)} className="btn border border-text/10 flex-1">cancel</button><button onClick={() => { logout() }} className="btn flex-1 bg-primary text-white">confirm</button></div>
                </div>
            </Sheet>
        </div>
    )
}

export default Settings