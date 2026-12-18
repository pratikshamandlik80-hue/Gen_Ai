import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Flag, Heart, MessageCircle, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/app/EmptyState";
import MatchDialog from "@/components/app/MatchDialog";
import LockedProfile from "@/components/app/LockedProfile";
import ProfileDetail from "@/components/app/ProfileDetail";
import ReportDialog from "@/components/app/ReportDialog";
import UpgradeDialog from "@/components/app/UpgradeDialog";
import { Button } from "@/components/ui/button";
import { getMemberProfile, blockUser, requestMessageToUser } from "@/lib/server/social-fns";
import { likeUser } from "@/lib/server/discovery-fns";

export const Route = createFileRoute("/_authed/member/$userId")({
  head: () => ({ meta: [{ title: "Member profile · HeartSync AI" }] }),
  component: MemberPage,
});

function MemberPage() {
  const { userId } = Route.useParams();
  const queryClient = useQueryClient();
  const fetchMember = useServerFn(getMemberProfile);
  const like = useServerFn(likeUser);
  const block = useServerFn(blockUser);
  const requestMessage = useServerFn(requestMessageToUser);
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [upgrade, setUpgrade] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["member", userId],
    queryFn: () => fetchMember({ data: { userId } }),
  });

  async function act(type) {
    setBusy(true);
    try {
      const res = await like({ data: { toUserId: userId, type } });
      if (!res.ok) {
        if (res.reason === "like_limit" || res.reason === "superlike_limit") {
          setUpgrade({
            title: "You're out of likes for today",
            message: "Premium members get unlimited likes, more Super Likes and see everyone who liked them.",
          });
        } else {
          toast.error("That didn't go through");
        }
        return;
      }
      if (res.matched) setMatch(res);
      else toast.success(type === "superlike" ? "Super Like sent" : "Like sent");
      queryClient.invalidateQueries({ queryKey: ["member", userId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestMessage() {
    setBusy(true);
    try {
      const res = await requestMessage({ data: { userId } });
      if (!res.ok) {
        toast.error(
          res.reason === "declined" ? "This member declined your message request" : "Request could not be sent",
        );
        return;
      }
      toast.success(res.status === "accepted" ? "You can message each other now" : "Message request sent");
      queryClient.invalidateQueries({ queryKey: ["member", userId] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      if (res.matchId) navigate({ to: "/messages/$matchId", params: { matchId: res.matchId } });
    } finally {
      setBusy(false);
    }
  }

  async function handleBlock() {
    const res = await block({ data: { userId } });
    if (res.ok) toast.success("Member blocked");
  }

  if (isLoading) return <div className="h-[60vh] animate-pulse rounded-3xl bg-muted" />;

  if (!data?.ok) {
    return (
      <EmptyState
        title="Profile not found"
        body="This member may have deleted their profile."
        action={<Button asChild className="rounded-full"><Link to="/discover">Back to discover</Link></Button>}
      />
    );
  }

  const profile = data.profile;

  const actions = data.isSelf ? (
    <Button asChild size="sm" className="rounded-full bg-brand-gradient text-white">
      <Link to="/my-profile">This is you — edit your profile</Link>
    </Button>
  ) : data.blocked ? (
    <p className="text-sm text-muted-foreground">You can't interact with this member.</p>
  ) : (
    <>
      {data.matchId ? (
        <Button asChild size="sm" className="rounded-full bg-brand-gradient text-white">
          <Link to="/messages/$matchId" params={{ matchId: data.matchId }}>
            <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> {data.messageStatus === "accepted" ? "Message" : "Open chat"}
          </Link>
        </Button>
      ) : (
        <>
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => act("pass")} disabled={busy}>
            Pass
          </Button>
          <Button size="sm" variant="outline" className="rounded-full border-secondary/40 text-secondary" onClick={() => act("superlike")} disabled={busy}>
            <Star className="mr-1.5 h-3.5 w-3.5" /> Super Like
          </Button>
          <Button size="sm" className="rounded-full bg-brand-gradient text-white" onClick={() => act("like")} disabled={busy}>
            <Heart className="mr-1.5 h-3.5 w-3.5" /> {data.likedMe ? "Like back" : "Like"}
          </Button>
          <Button size="sm" variant="outline" className="rounded-full" onClick={handleRequestMessage} disabled={busy}>
            <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> Request to message
          </Button>
        </>
      )}
      <Button size="sm" variant="ghost" className="ml-auto rounded-full text-muted-foreground" onClick={() => setReportTarget(profile)}>
        <Flag className="mr-1.5 h-3.5 w-3.5" /> Report
      </Button>
      <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground" onClick={handleBlock}>
        <Ban className="mr-1.5 h-3.5 w-3.5" /> Block
      </Button>
    </>
  );

  return (
    <div className="mx-auto w-full max-w-3xl">
      {data.isAdmin && !data.isSelf && (
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-secondary/12 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-secondary">
          <ShieldCheck className="h-3 w-3" /> Admin view — full profile
        </p>
      )}

      {data.locked ? (
        <LockedProfile profile={profile} actions={actions} />
      ) : (
        <ProfileDetail profile={profile} actions={actions} />
      )}

      <MatchDialog match={match} onClose={() => setMatch(null)} />
      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />
      <UpgradeDialog open={Boolean(upgrade)} onClose={() => setUpgrade(null)} title={upgrade?.title} message={upgrade?.message} />
    </div>
  );
}