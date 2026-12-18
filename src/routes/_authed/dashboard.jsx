import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff, Flame, Heart, MessageCircle, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/app/EmptyState";
import StatTile from "@/components/app/StatTile";
import { Image } from "@/components/ui/image";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useMyProfile } from "@/hooks/useMyProfile";
import { getDashboard } from "@/lib/server/social-fns";
import { boostProfile, setProfileVisibility } from "@/lib/server/profile-fns";
import { initialsOf, profileCompletion, timeAgo } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/dashboard")({
  head: () => ({ meta: [{ title: "Your dashboard · HeartSync AI" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const queryClient = useQueryClient();
  const { data: me } = useMyProfile();
  const fetchDashboard = useServerFn(getDashboard);
  const setVisibility = useServerFn(setProfileVisibility);
  const boost = useServerFn(boostProfile);

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => fetchDashboard(),
  });

  const visibility = useMutation({
    mutationFn: (visible) => setVisibility({ data: { visible } }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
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
      toast.success("Boosted for 30 minutes — you'll be shown first");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const profile = data?.profile ?? me?.profile;
  const completion = profileCompletion(profile);
  const tier = data?.membership?.tier ?? "free";
  const stats = data?.stats;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-56 animate-pulse rounded-xl bg-muted" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-muted" />)}
        </div>
        <div className="h-48 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Dashboard</p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl">
            Hey {profile?.full_name?.split(" ")[0] ?? "there"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {stats?.unread ? `${stats.unread} unread message${stats.unread > 1 ? "s" : ""} waiting.` : "Your profile is live and discoverable."}
          </p>
        </div>
        <Button asChild className="rounded-full bg-brand-gradient text-white">
          <Link to="/discover"><Flame className="mr-1.5 h-4 w-4" /> Start discovering</Link>
        </Button>
      </div>

      {(!profile || !profile.onboarding_complete) && (
        <div className="flex flex-col gap-3 rounded-3xl border border-primary/30 bg-primary/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Finish your profile to appear in discovery</p>
            <p className="mt-1 text-sm text-muted-foreground">
              You need a name, date of birth, city and at least one photo before people can find you.
            </p>
          </div>
          <Button asChild className="rounded-full bg-brand-gradient text-white">
            <Link to="/profile-setup">Complete profile</Link>
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Likes received" value={stats?.likesReceived ?? 0} icon={Heart} hint="All time" />
        <StatTile label="Matches" value={stats?.matches ?? 0} icon={Sparkles} hint="Mutual likes" accent="secondary" />
        <StatTile label="New messages" value={stats?.unread ?? 0} icon={MessageCircle} hint="Unread" />
        <StatTile
          label="Likes left today"
          value={data?.membership?.limits?.unlimitedLikes ? "∞" : Math.max(0, (data?.membership?.limits?.dailyLikes ?? 10) - (stats?.likesUsedToday ?? 0))}
          icon={Zap}
          hint={tier === "free" ? "Upgrade for unlimited" : "Unlimited likes"}
          accent="secondary"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Profile strength</p>
            <span className="text-sm font-bold text-primary">{completion.percent}%</span>
          </div>
          <Progress value={completion.percent} className="mt-3 h-2" />
          {completion.missing.length ? (
            <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
              {completion.missing.slice(0, 4).map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary/60" /> {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">Your profile is complete. Nice work.</p>
          )}
          <Button asChild variant="outline" size="sm" className="mt-4 rounded-full">
            <Link to="/edit-profile">Improve profile</Link>
          </Button>
        </div>

        <div className="surface space-y-4 p-5">
          <p className="text-sm font-semibold">Profile visibility</p>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border p-3">
            <div className="flex items-center gap-2.5">
              {profile?.visible === false ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-primary" />}
              <div>
                <p className="text-sm font-medium">{profile?.visible === false ? "Hidden" : "Visible"}</p>
                <p className="text-[0.7rem] text-muted-foreground">
                  {profile?.visible === false ? "Nobody new can find you" : "You appear in discovery"}
                </p>
              </div>
            </div>
            <Switch
              checked={profile?.visible !== false}
              onCheckedChange={(v) => visibility.mutate(v)}
              disabled={visibility.isPending}
              aria-label="Profile visibility"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full rounded-full"
            onClick={() => boostMutation.mutate()}
            disabled={boostMutation.isPending}
          >
            <Zap className="mr-1.5 h-4 w-4" /> Boost my profile
            {tier === "free" && <span className="ml-1.5 text-[0.65rem] uppercase tracking-wide text-primary">Premium</span>}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Recent matches</p>
            <Link to="/matches" className="text-xs font-medium text-primary hover:underline">View all</Link>
          </div>
          {data?.recentMatches?.length ? (
            <div className="mt-4 flex gap-3 overflow-x-auto no-scrollbar">
              {data.recentMatches.map((match) => (
                <Link key={match.id} to="/member/$userId" params={{ userId: match.profile.user_id }} className="w-24 shrink-0 text-center">
                  <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-muted">
                    {match.profile.photos?.[0] ? (
                      <Image src={match.profile.photos[0]} alt={match.profile.full_name} className="h-full w-full object-cover" fittingType="fill" />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-brand-gradient text-lg font-bold text-white">
                        {initialsOf(match.profile.full_name)}
                      </div>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-xs font-medium">{match.profile.full_name.split(" ")[0]}</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              No matches yet. Like a few profiles — matches appear the moment it's mutual.
            </p>
          )}
        </div>

        <div className="surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Recent conversations</p>
            <Link to="/messages" className="text-xs font-medium text-primary hover:underline">Open inbox</Link>
          </div>
          {data?.conversations?.length ? (
            <ul className="mt-3 space-y-1">
              {data.conversations.map((convo) => (
                <li key={convo.id}>
                  <Link to="/messages/$matchId" params={{ matchId: convo.id }} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-accent">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-white">
                      {initialsOf(convo.profile.full_name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{convo.profile.full_name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {convo.lastMessage?.content || "Photo"}
                      </span>
                    </span>
                    <span className="shrink-0 text-[0.65rem] text-muted-foreground">{timeAgo(convo.lastMessage?.created_date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No conversations yet.</p>
          )}
        </div>
      </div>

      {!data?.stats?.matches && (
        <EmptyState
          icon={Sparkles}
          title="Your first match is closer than you think"
          body="Profiles are shown in order of compatibility with your preferences. Like someone and they'll see it instantly."
          action={<Button asChild className="rounded-full bg-brand-gradient text-white"><Link to="/discover">Go to discover</Link></Button>}
        />
      )}
    </div>
  );
}