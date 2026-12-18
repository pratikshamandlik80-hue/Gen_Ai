import { createFileRoute } from "@tanstack/react-router";
import LegalPage from "@/components/site/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions · HeartSync AI" },
      { name: "description", content: "The rules for using HeartSync AI, including the 18+ requirement and community standards." },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      intro="These terms cover your use of HeartSync AI. By creating an account you agree to them."
      sections={[
        {
          heading: "1. You must be 18 or older",
          paragraphs: [
            "HeartSync AI is strictly for adults. You must be at least 18 years old to register, and your date of birth is checked during sign-up and profile setup. Accounts that misrepresent age are removed.",
          ],
        },
        {
          heading: "2. Your account",
          bullets: [
            "Use one account, in your own name, with accurate information about yourself.",
            "You are responsible for activity that happens under your account.",
            "Do not share your login details, and do not create an account for someone else.",
            "Impersonating another person, or using someone else's photos, is not allowed.",
          ],
        },
        {
          heading: "3. Community standards",
          bullets: [
            "No harassment, threats, hate speech or sexual content involving minors.",
            "No nudity or sexually explicit images in profiles or messages.",
            "No spam, advertising, solicitation or scams.",
            "No sharing of another member's private information, including screenshots of conversations, without their consent.",
          ],
        },
        {
          heading: "4. Moderation",
          paragraphs: [
            "Members can report profiles and block anyone. Reports are reviewed by platform administrators, who may suspend an account, remove content, or ban a member permanently. Suspended members are notified in the app.",
          ],
        },
        {
          heading: "5. Safety",
          paragraphs: [
            "HeartSync AI does not run background checks and cannot guarantee that every member is who they say they are. Meet people in public places, tell someone where you are going, and never send money to someone you met here.",
          ],
        },
        {
          heading: "6. Memberships and billing",
          paragraphs: [
            "Premium and Premium Plus are optional paid plans with the benefits and prices shown on the pricing page. Prices are in Indian rupees. A membership only starts after the payment provider confirms a successful payment.",
            "You can cancel at any time from My subscription. Access continues until the end of the period you paid for, then your account returns to the free limits. Nothing is deleted when a membership ends.",
            "This app currently has no payment provider connected, so memberships cannot be purchased. Complimentary memberships can only be granted by an administrator.",
          ],
        },
        {
          heading: "7. Content you upload",
          paragraphs: [
            "You keep ownership of your photos and text. You give HeartSync AI permission to show them to other members as part of the service. Do not upload anything you do not have the right to share.",
          ],
        },
        {
          heading: "8. Ending your account",
          paragraphs: [
            "You can delete your account at any time from Settings. We may suspend or remove accounts that break these terms. Deleting an account removes your profile, photos, likes, matches, messages and notifications.",
          ],
        },
        {
          heading: "9. Changes",
          paragraphs: [
            "These terms may be updated as the platform changes. Continuing to use HeartSync AI after an update means you accept the current version.",
          ],
        },
      ]}
    />
  );
}