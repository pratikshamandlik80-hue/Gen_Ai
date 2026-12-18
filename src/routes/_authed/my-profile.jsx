import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Eye, EyeOff, Pencil, Zap } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/app/EmptyState";
import ProfileDetail from "@/components/app/ProfileDetail";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useMyProfile } from "@/hooks/useMyProfile";
import { boostProfile, setProfileVisibility } from "@/lib/server/profile-fns";
import { profileCompletion } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/my-profile")({
  head: () => ({ meta: [{ title: "My profile · HeartSync AI" }] }),
  component: MyProfilePage,
});

function MyProfilePage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useMyProfile();
  const setVisibility = useServerFn(setProfileVisibility);
  const boost = useServerFn(boostProfile);

  const visibility = useMutation({
    mutationFn: (visible) => setVisibility({ data: { visible } }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success(res.visible ? "You're visible in discovery" : "You're hidden from discovery");
    },
  });

  const boostMutation = useMutation({
    mutationFn: () => boost(),
    onSuccess: (res) => {
      if (!res.ok) {
        toast.error("Profile boosts are a Premium feature");
        return;
      }
      toast.success("Boosted for 30 minutes");
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });

  if (isLoading) return <div className="h-[60vh] animate-pulse rounded-3xl bg-muted" />;

  const profile = data?.profile;
  if (!profile) {
    return (
      <EmptyState
        title="You don't have a profile yet"
        body="Set up your profile to appear in discovery and start matching."
        action={<Button asChild className="rounded-full bg-brand-gradient text-white"><Link to="/profile-setup">Create profile</Link></Button>}
      />
    );
  }

  const completion = profileCompletion(profile);
  const tier = data?.membership?.tier ?? "free";
  const isVisible = profile.visible !== false;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">My profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">This is what other members see · {completion.percent}% complete</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
            {isVisible ? <Eye className="h-3.5 w-3.5 text-primary" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
            <span className="text-xs font-medium">{isVisible ? "Visible" : "Hidden"}</span>
            <Switch
              checked={isVisible}
              onCheckedChange={(v) => visibility.mutate(v)}
              disabled={visibility.isPending}
              aria-label="Profile visibility"
            />
          </div>
          <Button asChild size="sm" className="rounded-full bg-brand-gradient text-white">
            <Link to="/edit-profile"><Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit</Link>
          </Button>
        </div>
      </div>

      <ProfileDetail
        profile={profile}
        showPreferences
        actions={
          <>
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => boostMutation.mutate()} disabled={boostMutation.isPending}>
              <Zap className="mr-1.5 h-3.5 w-3.5" /> Boost profile
            </Button>
            {tier === "free" ? (
              <Button asChild size="sm" variant="outline" className="rounded-full border-primary/40 text-primary">
                <Link to="/premium"><Crown className="mr-1.5 h-3.5 w-3.5" /> Upgrade for more visibility</Link>
              </Button>
            ) : (
              <span className="rounded-full bg-secondary/12 px-3 py-1.5 text-xs font-semibold capitalize text-secondary">
                {tier.replace("_", " ")} member
              </span>
            )}
            {completion.missing.length > 0 && (
              <span className="ml-auto text-xs text-muted-foreground">
                {completion.missing.length} thing{completion.missing.length > 1 ? "s" : ""} left to complete
              </span>
            )}
          </>
        }
      />
    </div>
  );
}