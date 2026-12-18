import { createFileRoute } from "@tanstack/react-router";
import ProfileWizard from "@/components/app/ProfileWizard";

export const Route = createFileRoute("/_authed/edit-profile")({
  head: () => ({ meta: [{ title: "Edit your profile · HeartSync AI" }] }),
  component: EditProfilePage,
});

function EditProfilePage() {
  return <ProfileWizard mode="edit" />;
}