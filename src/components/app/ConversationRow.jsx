import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { initialsOf, isOnline, timeAgo } from "@/lib/profile-utils";

export default function ConversationRow({ convo, userId, pending = false }) {
  const profile = convo.profile;
  const preview = pending
    ? "Waiting for them to accept your request"
    : convo.lastMessage
      ? `${convo.lastMessage.sender_id === userId ? "You: " : ""}${convo.lastMessage.content || "Photo"}`
      : "Say hello — you can message each other now";
  const stamp = pending ? "Request sent" : convo.lastMessage ? timeAgo(convo.lastMessage.created_date) : "";

  return (
    <li>
      <Link
        to="/messages/$matchId"
        params={{ matchId: convo.id }}
        className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-accent"
      >
        <span className="relative shrink-0">
          <span className="block h-12 w-12 overflow-hidden rounded-full bg-muted">
            {profile.photos?.[0] ? (
              <Image src={profile.photos[0]} alt={profile.full_name} className="h-full w-full object-cover" fittingType="fill" />
            ) : (
              <span className="grid h-full w-full place-items-center bg-brand-gradient text-sm font-bold text-white">
                {initialsOf(profile.full_name)}
              </span>
            )}
          </span>
          {isOnline(profile.last_active) && (
            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-card bg-green-500" />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className={`truncate text-sm ${convo.unread ? "font-bold" : "font-semibold"}`}>{profile.full_name}</span>
            <span className="shrink-0 text-[0.65rem] text-muted-foreground">{stamp}</span>
          </span>
          <span className="mt-0.5 flex items-center justify-between gap-2">
            <span className={`truncate text-xs ${convo.unread ? "font-medium text-foreground" : "text-muted-foreground"}`}>
              {preview}
            </span>
            {!pending && convo.unread > 0 && (
              <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand-gradient px-1.5 text-[0.6rem] font-bold text-white">
                {convo.unread}
              </span>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}