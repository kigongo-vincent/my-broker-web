import { Link } from "react-router"
import GlassDocument, { DocLabel, DocList, DocSection } from "../../components/base/GlassDocument"

const TermsPage = () => (
    <GlassDocument
        title="Terms and Conditions"
        intro="Please read how My Broker collects and uses your data, in line with Uganda's Data Protection and Privacy Act, 2019."
        updated="July 25th, 2026"
    >
        <DocSection title="1. Introduction">
            Welcome to My Broker ("we," "us," "our," or the "Platform"), a rental
            management service connecting property owners and brokers ("Listers")
            with people seeking rentals ("Seekers"). By creating an account or
            posting a listing, you agree to these Terms and to how we process your
            personal data, as described below and in our{" "}
            <Link to="/privacy-policy" className="font-medium text-white underline underline-offset-4">Privacy Policy</Link>.
        </DocSection>

        <DocSection title="2. Data we collect">
            <DocLabel>Account & profile data</DocLabel>
            <DocList items={["Full name", "Email address", "Phone number", "Profile photo", "Account credentials (stored encrypted)"]} />
            <DocLabel>Property listing data</DocLabel>
            <DocList items={["Property images", "Location / GPS coordinates", "Rental price", "Description and features"]} />
        </DocSection>

        <DocSection title="3. Why we collect it">
            We only use your data to run your account, publish and manage your
            listings, let interested Seekers reach out to you, prevent fraud, and
            improve your experience on the Platform. We do not sell your personal
            data, and we don't use it for anything beyond these purposes without
            asking you first.
        </DocSection>

        <DocSection title="4. Sharing between users">
            When a Seeker contacts a Lister, limited contact details (name, phone,
            email) are shared between the two of you so you can talk directly. Your
            listing's photos, price, and location are visible to other users of the
            Platform, since that's how the search works. You can choose to hide your
            phone number from public view in your privacy settings.
        </DocSection>

        <DocSection title="5. Data storage and security">
            We use reasonable technical safeguards — encryption, access controls,
            and secure hosting — to protect your data. We keep it only as long as
            needed to provide the service or as required by law.
        </DocSection>

        <DocSection title="6. Your rights">
            Under the DPA, you can at any time:
            <DocList items={[
                "Access the data we hold about you",
                "Correct inaccurate details",
                "Request deletion of your data",
                "Withdraw consent for optional processing",
                "Lodge a complaint with Uganda's Personal Data Protection Office",
            ]} />
        </DocSection>

        <DocSection title="7. Your responsibilities">
            Listers confirm they have the right to advertise the properties they
            post, and that listing details are accurate. Users agree not to upload
            false information, misuse other users' contact details, or post someone
            else's personal data without their consent.
        </DocSection>

        <DocSection title="8. Liability">
            The Platform facilitates connections between Seekers and Listers but is
            not a party to any rental agreement. We don't guarantee the accuracy of
            listings or the conduct of other users — please verify details
            independently before entering any agreement.
        </DocSection>

        <DocSection title="9. Changes to these terms">
            We may update these Terms from time to time. Continuing to use the
            Platform after changes take effect means you accept the updated Terms.
        </DocSection>

        <DocSection title="10. Governing law">
            These Terms are governed by the laws of the Republic of Uganda,
            including the Data Protection and Privacy Act, 2019.
        </DocSection>
    </GlassDocument>
)

export default TermsPage
