import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Bell, Crown, Eye, EyeOff, KeyRound, LogOut, Mail, ShieldCheck, Trash2, UserX } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import ThemeToggle from "@/components/site/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/lib/AuthContext";
import { useMyProfile } from "@/hooks/useMyProfile";
import { deleteMyAccount, setProfileVisibility } from "@/lib/server/profile-fns";
import { listBlocked, unblockUser } from "@/lib/server/social-fns";
import { initialsOf } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({ meta: [{ title: "Settings · HeartSync AI" }] }),
  component: SettingsPage,
});

function Row({ icon: Icon, title, body, action }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-4 last:border-0">
      <div className="flex gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-medium">{title}</p>
          {body && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{body}</p>}
        </div>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

function SettingsPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const { data } = useMyProfile();
  const setVisibility = useServerFn(setProfileVisibility);
  const fetchBlocked = useServerFn(listBlocked);
  const unblock = useServerFn(unblockUser);
  const removeAccount = useServerFn(deleteMyAccount);
  const [deleting, setDeleting] = useState(false);

  const profile = data?.profile;
  const tier = data?.membership?.tier ?? "free";
  const isVisible = profile?.visible !== false;

  const { data: blocked } = useQuery({ queryKey: ["blocked"], queryFn: () => fetchBlocked() });

  const visibility = useMutation({
    mutationFn: (visible) => setVisibility({ data: { visible } }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success(res.visible ? "You're visible in discovery" : "You're hidden from discovery");
    },
  });

  const unblockMutation = useMutation({
    mutationFn: (userId) => unblock({ data: { userId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["blocked"] });
      toast.success("Member unblocked");
    },
  });

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await removeAccount();
      if (!res.ok) {
        toast.error("Could not delete your account. Try again.");
        return;
      }
      toast.success("Your profile and data were deleted");
      setTimeout(() => base44.auth.logout(window.location.origin), 900);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your account, privacy and safety controls.</p>
      </div>

      <div className="surface flex items-center gap-3.5 p-5">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-white">
          {initialsOf(profile?.full_name ?? user?.full_name ?? "You")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{profile?.full_name ?? "Your profile"}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <Mail className="h-3 w-3" /> {user?.email}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
          {tier === "free" ? "Free" : tier.replace("_", " ")}
        </span>
      </div>

      <div className="surface px-5">
        <Row
          icon={isVisible ? Eye : EyeOff}
          title="Profile visibility"
          body={isVisible ? "You appear in other members' discovery." : "You're hidden from discovery. Existing matches can still chat."}
          action={<Switch checked={isVisible} onCheckedChange={(v) => visibility.mutate(v)} aria-label="Profile visibility" />}
        />
        <Row
          icon={Crown}
          title="Membership"
          body={tier === "free" ? "You're on the Free plan." : `You're on ${tier.replace("_", " ")}.`}
          action={<Button asChild size="sm" variant="outline" className="rounded-full"><Link to={tier === "free" ? "/premium" : "/subscription"}>{tier === "free" ? "Upgrade" : "Manage"}</Link></Button>}
        />
        <Row
          icon={Bell}
          title="Notifications"
          body="Likes, matches, messages and security alerts."
          action={<Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/notifications">Open</Link></Button>}
        />
        <Row
          icon={KeyRound}
          title="Password"
          body="Send yourself a secure link to set a new password."
          action={<Button asChild size="sm" variant="outline" className="rounded-full"><Link to="/forgot-password">Reset</Link></Button>}
        />
        <Row icon={ShieldCheck} title="Appearance" body="Switch between light and dark." action={<ThemeToggle className="border-border text-muted-foreground" />} />
        <Row icon={LogOut} title="Log out" body="Sign out on this device." action={<Button size="sm" variant="outline" className="rounded-full" onClick={logout}>Log out</Button>} />
      </div>

      <div className="surface p-5">
        <div className="flex items-center gap-2">
          <UserX className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Blocked members</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Blocked members can't see you in discovery and can't message you. They are never told.
        </p>
        {blocked?.items?.length ? (
          <ul className="mt-3 space-y-2">
            {blocked.items.map((item) => (
              <li key={item.user_id} className="flex items-center justify-between gap-3 rounded-2xl border border-border px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-muted text-[0.65rem] font-bold text-muted-foreground">
                    {initialsOf(item.full_name)}
                  </span>
                  <span className="truncate text-sm">{item.full_name}</span>
                </span>
                <Button size="sm" variant="ghost" className="rounded-full text-xs" onClick={() => unblockMutation.mutate(item.user_id)}>
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Ban className="h-3.5 w-3.5" /> You haven't blocked anyone.
          </p>
        )}
      </div>

      <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-5">
        <h2 className="text-sm font-semibold text-destructive">Delete account</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          This permanently deletes your profile, photos, likes, matches, messages and notifications, and signs you out.
          This cannot be undone.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" className="mt-4 rounded-full">
              <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete my account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-3xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Your profile and all conversations will be removed immediately. Other members will no longer see you.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-full">Keep my account</AlertDialogCancel>
              <AlertDialogAction className="rounded-full bg-destructive text-destructive-foreground" onClick={handleDelete} disabled={deleting}>
                {deleting ? "Deleting…" : "Yes, delete everything"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}