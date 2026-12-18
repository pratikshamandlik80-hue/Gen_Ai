import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Heart, Loader2, Lock, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/app/EmptyState";
import MatchDialog from "@/components/app/MatchDialog";
import ReportDialog from "@/components/app/ReportDialog";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { dismissLike, getWhoLikedMe, likeUser } from "@/lib/server/discovery-fns";
import { initialsOf, timeAgo } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/likes")({
  head: () => ({ meta: [{ title: "Likes · HeartSync AI" }] }),
  component: LikesPage,
});

function LikesPage() {
  const queryClient = useQueryClient();
  const fetchLikes = useServerFn(getWhoLikedMe);
  const like = useServerFn(likeUser);
  const dismiss = useServerFn(dismissLike);
  const [match, setMatch] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ["who-liked-me"], queryFn: () => fetchLikes() });

  async function likeBack(profile) {
    setBusyId(profile.user_id);
    try {
      const res = await like({ data: { toUserId: profile.user_id, type: "like" } });
      if (!res.ok) {
        toast.error(res.reason === "like_limit" ? "You've used today's likes — upgrade for unlimited" : "Could not like back");
        return;
      }
      if (res.matched) setMatch(res);
      else toast.success("Like sent");
      queryClient.invalidateQueries({ queryKey: ["who-liked-me"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } finally {
      setBusyId(null);
    }
  }

  async function removeLike(likeId) {
    setRemovingId(likeId);
    try {
      const res = await dismiss({ data: { likeId } });
      if (!res.ok) {
        toast.error("Could not remove that like");
        return;
      }
      toast.success("Removed from your likes");
      queryClient.invalidateQueries({ queryKey: ["who-liked-me"] });
      queryClient.invalidateQueries({ queryKey: ["badges"] });
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl">Likes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {data?.locked
            ? `${data.count} ${data.count === 1 ? "person has" : "people have"} liked you.`
            : "People who liked you. Like them back to match instantly, or remove anyone you're not interested in."}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-muted" />)}
        </div>
      ) : data?.locked ? (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-brand-soft p-6 sm:p-8">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-md">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-primary">
                  <Lock className="h-3 w-3" /> Premium
                </span>
                <h2 className="mt-3 font-display text-2xl sm:text-3xl">
                  {data.count > 0 ? `${data.count} ${data.count === 1 ? "person" : "people"} already liked you` : "See who likes you"}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Premium members see every profile that liked them and can match back in one tap. You're missing
                  out on the easiest matches on HeartSync AI.
                </p>
              </div>
              <Button asChild className="shrink-0 rounded-full bg-brand-gradient text-white">
                <Link to="/premium"><Crown className="mr-1.5 h-4 w-4" /> See plans</Link>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].slice(0, Math.max(3, Math.min(6, data.count || 3))).map((i) => (
              <div key={i} className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-border bg-muted">
                <div className="h-full w-full bg-gradient-to-br from-secondary/25 via-muted to-primary/25 backdrop-blur-xl" />
                <div className="absolute inset-0 grid place-items-center">
                  <Lock className="h-6 w-6 text-muted-foreground/60" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : data?.items?.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {data.items.map(({ profile, type, likedAt, likeId }) => (
            <div key={profile.user_id} className="overflow-hidden rounded-3xl border border-border bg-card">
              <Link to="/member/$userId" params={{ userId: profile.user_id }} className="relative block aspect-[3/4] bg-muted">
                {profile.photos?.[0] ? (
                  <Image src={profile.photos[0]} alt={profile.full_name} className="h-full w-full object-cover" fittingType="fill" />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-brand-gradient text-2xl font-bold text-white">
                    {initialsOf(profile.full_name)}
                  </div>
                )}
                {type === "superlike" && (
                  <span className="absolute left-2 top-2 rounded-full bg-secondary px-2 py-0.5 text-[0.6rem] font-bold uppercase text-white">
                    Super Like
                  </span>
                )}
              </Link>
              <div className="p-3">
                <p className="truncate text-sm font-semibold">{profile.full_name.split(" ")[0]}, {profile.age}</p>
                <p className="truncate text-[0.7rem] text-muted-foreground">{profile.city} · {timeAgo(likedAt)}</p>
                <div className="mt-2.5 flex gap-1.5">
                  <Button
                    size="sm"
                    className="flex-1 rounded-full bg-brand-gradient text-white"
                    onClick={() => likeBack(profile)}
                    disabled={busyId === profile.user_id}
                  >
                    <Heart className="mr-1 h-3.5 w-3.5" /> Like back
                  </Button>
                  <Button size="sm" variant="outline" className="rounded-full px-2.5" onClick={() => setReportTarget(profile)} aria-label="Report">
                    <Sparkles className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full px-2.5 hover:border-destructive hover:text-destructive"
                    onClick={() => removeLike(likeId)}
                    disabled={removingId === likeId}
                    aria-label="Remove from your likes"
                  >
                    {removingId === likeId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Heart}
          title="No likes yet"
          body="When someone likes your profile, they'll appear here. A complete profile with a clear photo gets far more likes."
          action={<Button asChild className="rounded-full bg-brand-gradient text-white"><Link to="/discover">Start discovering</Link></Button>}
        />
      )}

      <MatchDialog match={match} onClose={() => setMatch(null)} />
      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}