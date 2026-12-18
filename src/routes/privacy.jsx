import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/site/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy · HeartSync AI" },
      { name: "description", content: "What HeartSync AI collects, who can see it, and how to remove it." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="HeartSync AI only works if you trust it with who you are. This page explains exactly what we store, who can see it, and how to get rid of it."
      sections={[
        {
          heading: "1. Who can use HeartSync AI",
          paragraphs: [
            "You must be 18 or older to create an account. Date of birth is collected at sign-up and checked again when you build your profile; accounts that fail the check cannot use the dating features.",
          ],
        },
        {
          heading: "2. What we collect",
          bullets: [
            "Account details: your email address, and a password that is stored securely by the platform's authentication service. We never store your password in the app's own database.",
            "Profile details you choose to add: name, date of birth, gender, who you are interested in, city and state, bio, interests, education, profession, relationship goal, languages, lifestyle answers and photos.",
            "Activity: likes, passes, super likes, matches, messages, blocks and reports, plus a timestamp each time you open the app so we can show who is active.",
            "Billing: your plan, billing period, status and payment references. Card details are never stored on HeartSync AI — they are handled entirely by the payment provider.",
          ],
        },
        {
          heading: "3. What other members can see",
          paragraphs: [
            "Other signed-in members can see your profile: your name, age, city and state, bio, photos, interests and the details you filled in. They can never see your email address, your exact location or your date of birth.",
            "Your age is shown, your birthday is not. Distance is shown at city level only, never as an address.",
          ],
        },
        {
          heading: "4. Messages and matches",
          paragraphs: [
            "Only you and the person you matched with can read a conversation. Nobody can message you unless you have both liked each other. If you block someone, they disappear from your discovery and cannot message you again.",
          ],
        },
        {
          heading: "5. Photos",
          paragraphs: [
            "Profile photos and photos you send in chat are stored on public file storage, which means anyone who has the exact file link can open the image. The links are not listed or searchable, but treat them as public.",
          ],
        },
        {
          heading: "6. Reports and moderation",
          paragraphs: [
            "When you report a member, the report goes to the platform administrators with the reason you selected and any details you wrote. The reported member is never told who reported them. Administrators can suspend accounts that break these rules.",
          ],
        },
        {
          heading: "7. Payments",
          paragraphs: [
            "Memberships are only activated after a payment provider confirms a real payment on the server. No payment provider is currently connected to this app, so nothing can be charged and premium access cannot be purchased until the app owner configures one.",
          ],
        },
        {
          heading: "8. Your control over your data",
          bullets: [
            "Hide your profile from discovery at any time in Settings or on your profile page.",
            "Delete any photo you uploaded from the profile editor.",
            "Delete your account from Settings, which permanently removes your profile, photos, likes, matches, messages and notifications and signs you out.",
          ],
        },
        {
          heading: "9. Cookies and local storage",
          paragraphs: [
            "The app stores your session token and your light/dark theme choice in your browser. We do not run third-party advertising trackers on HeartSync AI.",
          ],
        },
      ]}
    />
  );
}