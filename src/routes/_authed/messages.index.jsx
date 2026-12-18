import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle } from "lucide-react";
import EmptyState from "@/components/app/EmptyState";
import ConversationRow from "@/components/app/ConversationRow";
import MessageRequestRow from "@/components/app/MessageRequestRow";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { getMatches } from "@/lib/server/social-fns";

export const Route = createFileRoute("/_authed/messages/")({
  head: () => ({ meta: [{ title: "Messages · HeartSync AI" }] }),
  component: MessagesPage,
});

function MessagesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fetchMatches = useServerFn(getMatches);
  const { data, isLoading } = useQuery({ queryKey: ["matches"], queryFn: () => fetchMatches() });

  const matches = data?.matches ?? [];
  const requests = matches.filter((m) => m.messageStatus === "requested" && m.requestedBy !== user?.id);
  const pending = matches.filter((m) => m.messageStatus === "requested" && m.requestedBy === user?.id);
  const conversations = matches.filter((m) => m.lastMessage || m.messageStatus === "accepted");

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["matches"] });
  const isEmpty = !requests.length && !pending.length && !conversations.length;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl">Messages</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Chat opens once you both accept a message request. Only people you've matched with can reach you.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-3xl bg-muted" />
          ))}
        </div>
      ) : isEmpty ? (
        <EmptyState
          icon={MessageCircle}
          title="No conversations yet"
          body="When you match with someone you can send a message request. Nothing gets through until they accept."
          action={
            <Button asChild className="rounded-full bg-brand-gradient text-white">
              <Link to="/discover">Find someone</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {requests.length > 0 && (
            <section>
              <h2 className="mb-2 px-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-secondary">
                Message requests
              </h2>
              <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
                {requests.map((match) => (
                  <MessageRequestRow key={match.id} match={match} onDone={refresh} />
                ))}
              </ul>
            </section>
          )}

          {conversations.length > 0 && (
            <section>
              <h2 className="mb-2 px-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Chats
              </h2>
              <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
                {conversations.map((convo) => (
                  <ConversationRow key={convo.id} convo={convo} userId={user?.id} />
                ))}
              </ul>
            </section>
          )}

          {pending.length > 0 && (
            <section>
              <h2 className="mb-2 px-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Waiting for a reply
              </h2>
              <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
                {pending.map((convo) => (
                  <ConversationRow key={convo.id} convo={convo} userId={user?.id} pending />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}