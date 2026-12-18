import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart, MessageCircle } from "lucide-react";
import EmptyState from "@/components/app/EmptyState";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { getMatches } from "@/lib/server/social-fns";
import { initialsOf, isOnline, timeAgo } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/matches")({
  head: () => ({ meta: [{ title: "Your matches · HeartSync AI" }] }),
  component: MatchesPage,
});

function MatchesPage() {
  const fetchMatches = useServerFn(getMatches);
  const { data, isLoading } = useQuery({ queryKey: ["matches"], queryFn: () => fetchMatches() });
  const matches = (data?.matches ?? []).filter((m) => m.origin === "match");

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl">Matches</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {matches.length ? `${matches.length} mutual connection${matches.length > 1 ? "s" : ""}. Send a message request to start chatting.` : "Mutual likes show up here."}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-muted" />)}
        </div>
      ) : matches.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {matches.map((match) => (
            <div key={match.id} className="group overflow-hidden rounded-3xl border border-border bg-card">
              <Link to="/member/$userId" params={{ userId: match.profile.user_id }} className="relative block aspect-[3/4] bg-muted">
                {match.profile.photos?.[0] ? (
                  <Image src={match.profile.photos[0]} alt={match.profile.full_name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" fittingType="fill" />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-brand-gradient text-2xl font-bold text-white">
                    {initialsOf(match.profile.full_name)}
                  </div>
                )}
                {isOnline(match.profile.last_active) && (
                  <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[0.6rem] font-semibold text-white backdrop-blur">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-400" /> Online
                  </span>
                )}
                {match.unread > 0 && (
                  <span className="absolute right-2.5 top-2.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-gradient px-1.5 text-[0.6rem] font-bold text-white">
                    {match.unread}
                  </span>
                )}
              </Link>
              <div className="p-3">
                <p className="truncate text-sm font-semibold">
                  {match.profile.full_name.split(" ")[0]}, {match.profile.age}
                </p>
                <p className="truncate text-[0.7rem] text-muted-foreground">{match.profile.city}</p>
                <Button asChild size="sm" className="mt-2.5 w-full rounded-full bg-brand-gradient text-white">
                  <Link to="/messages/$matchId" params={{ matchId: match.id }}>
                    <MessageCircle className="mr-1 h-3.5 w-3.5" />
                    {match.lastMessage ? "Continue chat" : "Say hello"}
                  </Link>
                </Button>
                {match.lastMessage && (
                  <p className="mt-2 truncate text-[0.65rem] text-muted-foreground">
                    {match.lastMessage.content || "Photo"} · {timeAgo(match.lastMessage.created_date)}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Heart}
          title="No matches yet"
          body="A match happens when you and someone else both like each other. Start in Discover — the people there already match your preferences."
          action={<Button asChild className="rounded-full bg-brand-gradient text-white"><Link to="/discover">Start discovering</Link></Button>}
        />
      )}
    </div>
  );
}