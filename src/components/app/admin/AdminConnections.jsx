import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Heart, HeartHandshake, Loader2, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { adminDeleteLike, adminDeleteMatch } from "@/lib/server/admin-fns";
import { timeAgo } from "@/lib/profile-utils";

const VIEWS = [
  { key: "matches", label: "Matches", icon: HeartHandshake },
  { key: "likes", label: "Likes", icon: Heart },
  { key: "passes", label: "Passes", icon: X },
];

const CHAT_STATUS = {
  none: "No chat request yet",
  requested: "Message request pending",
  accepted: "Chat open",
  declined: "Message request declined",
};

const TYPE_STYLES = {
  like: "bg-primary/10 text-primary",
  superlike: "bg-secondary/15 text-secondary",
  pass: "bg-muted text-muted-foreground",
};

export default function AdminConnections({ data, onChanged }) {
  const remove = useServerFn(adminDeleteLike);
  const removeMatch = useServerFn(adminDeleteMatch);
  const [view, setView] = useState("matches");
  const [busyId, setBusyId] = useState(null);

  async function removeLike(likeId) {
    setBusyId(likeId);
    try {
      const res = await remove({ data: { likeId } });
      if (!res.ok) {
        toast.error("Could not remove that like");
        return;
      }
      toast.success("Like removed");
      onChanged?.();
    } finally {
      setBusyId(null);
    }
  }

  async function deleteMatch(matchId) {
    setBusyId(matchId);
    try {
      const res = await removeMatch({ data: { matchId } });
      if (!res.ok) {
        toast.error("Could not remove that match");
        return;
      }
      toast.success("Match removed");
      onChanged?.();
    } finally {
      setBusyId(null);
    }
  }

  const connections = data.connections ?? { matches: [], likes: [] };
  const byId = new Map(data.members.map((m) => [m.id, m]));
  const name = (id) => byId.get(id)?.full_name ?? "Member";
  const city = (id) => byId.get(id)?.city ?? "";

  const realLikes = connections.likes.filter((l) => l.type !== "pass");
  const passes = connections.likes.filter((l) => l.type === "pass");
  const rows = view === "matches" ? connections.matches : view === "likes" ? realLikes : passes;

  return (
    <div>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[
          { label: "Matches", value: connections.matches.length },
          { label: "Likes", value: realLikes.length },
          { label: "Passes", value: passes.length },
        ].map((tile) => (
          <div key={tile.label} className="rounded-2xl border border-border bg-card px-3 py-3 text-center">
            <p className="font-display text-2xl">{tile.value}</p>
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">{tile.label}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex gap-1.5 overflow-x-auto no-scrollbar">
        {VIEWS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
              view === key ? "bg-brand-gradient text-white" : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {view === "matches" && (
        <p className="mb-3 rounded-2xl border border-dashed border-border bg-muted/40 px-3.5 py-2.5 text-[0.7rem] text-muted-foreground">
          Chats are private to the two members. Admins can see who matched and whether a chat is open, never the messages.
        </p>
      )}

      {rows.length ? (
        <div className="space-y-2">
          {rows.map((row) => {
            if (view === "matches") {
              return (
                <div key={row.id} className="rounded-2xl border border-border bg-card px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                      <span>{name(row.a)}</span>
                      <HeartHandshake className="h-3.5 w-3.5 text-primary" />
                      <span>{name(row.b)}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-[0.65rem] text-muted-foreground">{timeAgo(row.at)}</span>
                      <button
                        type="button"
                        onClick={() => deleteMatch(row.id)}
                        disabled={busyId === row.id}
                        className="grid h-7 w-7 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-50"
                        aria-label="Remove this match"
                      >
                        {busyId === row.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[city(row.a), city(row.b)].filter(Boolean).join(" · ") || "Location not shared"}
                    {` · ${CHAT_STATUS[row.messageStatus] ?? CHAT_STATUS.none}`}
                  </p>
                </div>
              );
            }

            return (
              <div key={row.id} className="rounded-2xl border border-border bg-card px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                    <span>{name(row.from)}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{name(row.to)}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase ${TYPE_STYLES[row.type] ?? ""}`}>
                      {row.type === "superlike" && <Star className="h-2.5 w-2.5" />}
                      {row.type === "superlike" ? "Super like" : row.type}
                    </span>
                    <span className="text-[0.65rem] text-muted-foreground">{timeAgo(row.at)}</span>
                    <button
                      type="button"
                      onClick={() => removeLike(row.id)}
                      disabled={busyId === row.id}
                      className="grid h-7 w-7 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-50"
                      aria-label="Delete this like"
                    >
                      {busyId === row.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
                {row.note && <p className="mt-1 text-xs text-muted-foreground">“{row.note}”</p>}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="rounded-3xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
          {view === "matches" ? "No matches yet." : view === "likes" ? "No likes yet." : "No passes yet."}
        </p>
      )}
    </div>
  );
}