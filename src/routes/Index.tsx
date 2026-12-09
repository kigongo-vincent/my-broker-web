import { Navigate, Route, Routes } from "react-router"
import auth from "./auth"
import tabs from "./tabs"
import Upload from "../pages/tabs/user/Upload"
import { ChatRoute } from "../pages/tabs/user/ChatRoom"
import PostDetails from "../pages/tabs/user/PostDetails"
import Profile from "../pages/tabs/user/Profile"
import Search from "../pages/tabs/user/Search"
import Filter from "../pages/tabs/user/Filter"
import Account from "../pages/tabs/user/Account"
import Verify from "../pages/tabs/user/Verify"
import PhoneChange from "../pages/tabs/user/PhoneChange"
import MapP from "../pages/tabs/user/MapP"
import NotFound from "../pages/NotFound"
import Terms from "../pages/auth/Terms"
import PrivacyPolicy from "../pages/auth/PrivacyPolicy"
import ChatFilter from "../components/base/ChatFilter"
import Privacy from "../pages/tabs/user/Privacy"
import SettingsPane from "../components/pages/settings/SettingsPane"
import Permissions from "../pages/tabs/user/Permissions"


const Index = () => {

    return (
        <div>
            <Routes>
                <Route path="/" Component={() => <Navigate to="/tabs/user/" replace />} />
                <Route path="/auth/*" Component={auth} />
                <Route path="/chat-filter" Component={ChatFilter} />
                <Route path="/upload" Component={Upload} />
                <Route path="/tabs/*" Component={tabs} />
                <Route path="/terms" Component={Terms} />
                <Route path="/privacy-policy" Component={PrivacyPolicy} />

                <Route path="/chat/:id" Component={ChatRoute} />
                <Route path="/post/:postId" Component={PostDetails} />
                <Route path="/post/:source/:postId" Component={PostDetails} />
                <Route path="/profile/:id" Component={Profile} />
                <Route path="/profile/:source/:id" Component={Profile} />
                <Route path="/search/:query" Component={Search} />
                <Route path="/map" Component={MapP} />
                <Route path="/filters" Component={Filter} />
                <>
                    <>
                        {/* desktop: these open inside the Settings page (list + section) */}
                        <Route path="/account" element={<SettingsPane title="Profile & account"><Account /></SettingsPane>} />
                        <Route path="/verification" element={<SettingsPane title="ID verification"><Verify /></SettingsPane>} />
                        <Route path="/phone" element={<SettingsPane title="Change phone number"><PhoneChange /></SettingsPane>} />
                        <Route path="/privacy" element={<SettingsPane title="Privacy"><Privacy /></SettingsPane>} />
                        <Route path="/permissions" element={<SettingsPane title="App permissions"><Permissions /></SettingsPane>} />
                    </>
                </>
                <Route path="/*" Component={NotFound} />
            </Routes>
        </div>
    )
}

export default Index