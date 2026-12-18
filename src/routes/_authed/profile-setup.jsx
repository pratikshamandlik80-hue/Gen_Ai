import { createFileRoute } from "@tanstack/react-router";
import ProfileWizard from "@/components/app/ProfileWizard";

export const Route = createFileRoute("/_authed/profile-setup")({
  head: () => ({ meta: [{ title: "Set up your profile · HeartSync AI" }] }),
  component: ProfileSetupPage,
});

function ProfileSetupPage() {
  return <ProfileWizard mode="setup" />;
}