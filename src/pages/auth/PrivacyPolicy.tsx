import { Link } from "react-router"
import GlassDocument, { DocLabel, DocList, DocSection } from "../../components/base/GlassDocument"

/*
 * Public privacy policy. Kept consistent with the Terms page and with what
 * the app actually does (Google sign-in, device location in filters, camera
 * for uploads / face verification, analytics, local storage for sign-in).
 * Have it reviewed before relying on it legally.
 */
const PrivacyPolicy = () => (
    <GlassDocument
        title="Privacy Policy"
        intro="How My Broker collects, uses and protects your personal data, in line with Uganda's Data Protection and Privacy Act, 2019."
        updated="December 9th, 2026"
    >
        <DocSection title="1. Who we are">
            My Broker ("we," "us," "our," or the "Platform") connects property owners
            and brokers ("Listers") with people looking for rentals ("Seekers"). This
            policy explains what personal data we handle when you use the Platform and
            the choices you have. It works together with our{" "}
            <Link to="/terms" className="font-medium text-white underline underline-offset-4">Terms and Conditions</Link>.
        </DocSection>

        <DocSection title="2. Data we collect">
            <DocLabel>Data you give us</DocLabel>
            <DocList items={[
                "Account details: full name, email address, phone number and profile photo",
                "Your sign-in pin (stored encrypted, never in plain text)",
                "Broker details, if you register as a broker (fees and a short bio)",
                "Listings you post: photos, videos, location, price, description and features",
                "Messages you send to other users through in-app chat",
                "Photos taken for identity (face) verification, if you request a verification badge",
            ]} />
            <DocLabel>Data from your device</DocLabel>
            <DocList items={[
                "Your location, only when you choose \"use current location\" (for example when searching or listing a property)",
                "Camera access, only while you take photos for a listing or for verification",
                "Basic usage and device information collected by analytics, to understand how the Platform is used",
            ]} />
            <DocLabel>Data from Google</DocLabel>
            <DocList items={[
                "If you continue with Google, we receive your name, email address and profile photo from your Google account",
            ]} />
        </DocSection>

        <DocSection title="3. How we use it">
            We use your data to create and run your account, sign you in securely,
            publish and manage your listings, show relevant properties, let Seekers and
            Listers contact each other, verify accounts, prevent fraud and misuse, and
            improve the Platform. We do not sell your personal data.
        </DocSection>

        <DocSection title="4. What other users can see">
            Your name and profile photo are visible on your listings and profile.
            Listing photos, price and location are public, since that is how search
            works. Your phone number is shown to other users unless you choose to hide
            it in your privacy settings. When you chat with someone, they see the
            messages you send them.
        </DocSection>

        <DocSection title="5. Third-party content and services">
            Some listings shown on the Platform come from public TikTok videos and are
            played through TikTok's own player, which is subject to TikTok's privacy
            policy. Google sign-in, maps and analytics are provided by third parties
            that process data under their own policies.
        </DocSection>

        <DocSection title="6. Storage on your device">
            We keep your sign-in session and a short-lived copy of the property feed in
            your browser's local storage so the app opens quickly and keeps you signed
            in. Signing out clears your session.
        </DocSection>

        <DocSection title="7. Security and retention">
            We use reasonable technical safeguards, including encryption, access
            controls and secure hosting, to protect your data. We keep it only as long
            as needed to provide the service or as required by law.
        </DocSection>

        <DocSection title="8. Your rights">
            Under the Data Protection and Privacy Act, 2019, you can at any time:
            <DocList items={[
                "Access the personal data we hold about you",
                "Correct inaccurate details (most can be edited in Settings)",
                "Request deletion of your data",
                "Withdraw consent for optional processing, such as location access",
                "Lodge a complaint with Uganda's Personal Data Protection Office",
            ]} />
            <p className="mt-3">
                To use these rights, update your details in Settings or contact our
                support team.
            </p>
        </DocSection>

        <DocSection title="9. Changes to this policy">
            We may update this policy from time to time. The date at the top shows when
            it last changed. Continuing to use the Platform after an update means you
            accept the revised policy.
        </DocSection>
    </GlassDocument>
)

export default PrivacyPolicy
