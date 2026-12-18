import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Ban, Flame, Heart, RotateCcw, SlidersHorizontal, Star, X } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/app/EmptyState";
import FilterDialog from "@/components/app/FilterDialog";
import FlagToAdminDialog from "@/components/app/FlagToAdminDialog";
import MatchDialog from "@/components/app/MatchDialog";
import ProfileCard from "@/components/app/ProfileCard";
import ReportDialog from "@/components/app/ReportDialog";
import UpgradeDialog from "@/components/app/UpgradeDialog";
import { Button } from "@/components/ui/button";
import { getDiscoverFeed, likeUser, undoPass } from "@/lib/server/discovery-fns";
import { blockUser } from "@/lib/server/social-fns";

export const Route = createFileRoute("/_authed/discover")({
  head: () => ({ meta: [{ title: "Discover · HeartSync AI" }] }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const queryClient = useQueryClient();
  const feed = useServerFn(getDiscoverFeed);
  const like = useServerFn(likeUser);
  const undo = useServerFn(undoPass);
  const block = useServerFn(blockUser);

  const [filters, setFilters] = useState({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [match, setMatch] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [adminTarget, setAdminTarget] = useState(null);
  const [upgrade, setUpgrade] = useState(null);
  const [busy, setBusy] = useState(false);
  const [lastPassed, setLastPassed] = useState(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["discover", filters],
    queryFn: () => feed({ data: { filters } }),
  });

  useEffect(() => {
    setIndex(0);
    setLastPassed(null);
  }, [data?.profiles]);

  const profiles = data?.profiles ?? [];
  const current = profiles[index];
  const tier = data?.membership?.tier ?? "free";
  const activeFilterCount = Object.values(filters ?? {}).filter((v) => (Array.isArray(v) ? v.length : v)).length;

  async function act(type) {
    if (!current || busy) return;
    setBusy(true);
    try {
      const res = await like({ data: { toUserId: current.user_id, type } });
      if (!res.ok) {
        if (res.reason === "like_limit") {
          setUpgrade({
            title: "You've used today's likes",
            message: "Free members get 10 likes a day. Premium gives you unlimited likes, Super Likes and everyone who liked you.",
          });
        } else if (res.reason === "superlike_limit") {
          setUpgrade({
            title: "Out of Super Likes",
            message: "Free members get one Super Like a day. Premium gives you five, Premium Plus gives you ten.",
          });
        } else if (res.reason === "blocked") {
          toast.error("You can't interact with this member");
        }
        if (res.reason === "already_acted") setIndex((i) => i + 1);
        return;
      }

      if (type === "pass") setLastPassed(current.user_id);
      else setLastPassed(null);

      if (res.matched) setMatch(res);
      setIndex((i) => i + 1);
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["badges"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleBlock(profile) {
    const res = await block({ data: { userId: profile.user_id } });
    if (res.ok) {
      toast.success(`${profile.full_name.split(" ")[0]} is blocked`);
      setIndex((i) => i + 1);
      queryClient.invalidateQueries({ queryKey: ["discover"] });
    }
  }

  function handleSentToAdmin() {
    toast.success("Sent to our team. This profile is passed.");
    setIndex((i) => i + 1);
    queryClient.invalidateQueries({ queryKey: ["discover"] });
  }

  async function handleUndo() {
    if (!lastPassed) return;
    const res = await undo({ data: { toUserId: lastPassed } });
    if (!res.ok) {
      setUpgrade({ title: "Undo is a Premium feature", message: "Premium members can undo their last pass and give someone a second look." });
      return;
    }
    toast.success("Pass undone");
    setIndex((i) => Math.max(0, i - 1));
    setLastPassed(null);
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-3xl">Discover</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {data?.membership?.unlimitedLikes
              ? "Unlimited likes"
              : `${data?.remaining?.likes ?? 0} likes left today`}
            {tier !== "free" && " · Premium"}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {lastPassed && (
            <Button variant="outline" size="sm" className="rounded-full" onClick={handleUndo}>
              <RotateCcw className="mr-1 h-3.5 w-3.5" /> Undo
            </Button>
          )}
          <Button variant="outline" size="sm" className="relative rounded-full" onClick={() => setFilterOpen(true)}>
            <SlidersHorizontal className="mr-1 h-3.5 w-3.5" /> Filters
            {activeFilterCount > 0 && (
              <span className="ml-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.6rem] font-bold text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="aspect-[4/5] w-full animate-pulse rounded-[1.75rem] bg-muted" />
      ) : data?.needsProfile ? (
        <EmptyState
          icon={Flame}
          title="Finish your profile first"
          body="Discovery needs your city, date of birth and a photo before it can show you anyone."
          action={<Button asChild className="rounded-full bg-brand-gradient text-white"><Link to="/profile-setup">Complete profile</Link></Button>}
        />
      ) : current ? (
        <>
          <ProfileCard
            profile={current}
            onReport={setReportTarget}
            onBlock={handleBlock}
            onSendToAdmin={setAdminTarget}
          />

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => act("pass")}
              disabled={busy}
              className="grid h-16 w-16 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-transform hover:scale-105 hover:text-foreground active:scale-95 disabled:opacity-50"
              aria-label="Pass"
            >
              <X className="h-7 w-7" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={() => act("superlike")}
              disabled={busy}
              className="grid h-12 w-12 place-items-center rounded-full border border-secondary/40 bg-secondary/10 text-secondary transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
              aria-label="Super Like"
            >
              <Star className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={() => act("like")}
              disabled={busy}
              className="grid h-16 w-16 place-items-center rounded-full bg-brand-gradient text-white shadow-[0_18px_40px_-16px_rgba(255,64,129,0.9)] transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
              aria-label="Like"
            >
              <Heart className="h-7 w-7" strokeWidth={2.2} />
            </button>
          </div>

          <p className="mt-4 text-center text-[0.7rem] text-muted-foreground">
            {index + 1} of {profiles.length} in this batch · Super Likes left today: {data?.remaining?.superlikes ?? 0}
          </p>
        </>
      ) : (
        <EmptyState
          icon={Flame}
          title="You've seen everyone for now"
          body="New members join every day. Widen your filters or check back a little later."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => refetch()} disabled={isFetching} className="rounded-full bg-brand-gradient text-white">
                {isFetching ? "Refreshing…" : "Refresh"}
              </Button>
              <Button variant="outline" className="rounded-full" onClick={() => setFilterOpen(true)}>Change filters</Button>
            </div>
          }
        />
      )}

      <div className="mt-6 flex items-start gap-2 rounded-2xl border border-border bg-card/60 p-3 text-[0.7rem] leading-relaxed text-muted-foreground">
        <Ban className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Blocked members and profiles you've passed never appear again. Don't like a profile? Report it, or pass and send it to our team, from its menu.
      </div>

      <FilterDialog
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onApply={setFilters}
        tier={tier}
      />
      <MatchDialog match={match} onClose={() => setMatch(null)} />
      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />
      {adminTarget && (
        <FlagToAdminDialog target={adminTarget} onClose={() => setAdminTarget(null)} onSent={handleSentToAdmin} />
      )}
      <UpgradeDialog open={Boolean(upgrade)} onClose={() => setUpgrade(null)} title={upgrade?.title} message={upgrade?.message} />
    </div>
  );
}