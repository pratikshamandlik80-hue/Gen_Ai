import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { respondToMessageRequest } from "@/lib/server/social-fns";
import { initialsOf, timeAgo } from "@/lib/profile-utils";

export default function MessageRequestRow({ match, onDone }) {
  const respond = useServerFn(respondToMessageRequest);
  const [busy, setBusy] = useState(false);

  async function handle(accept) {
    setBusy(true);
    try {
      const res = await respond({ data: { matchId: match.id, accept } });
      if (!res.ok) {
        toast.error("That request is no longer available");
        onDone?.();
        return;
      }
      toast.success(accept ? "Chat opened" : "Request declined");
      onDone?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="px-4 py-3.5">
      <div className="flex items-center gap-3.5">
        <Link to="/member/$userId" params={{ userId: match.profile.user_id }} className="shrink-0">
          <span className="block h-12 w-12 overflow-hidden rounded-full bg-muted">
            {match.profile.photos?.[0] ? (
              <Image
                src={match.profile.photos[0]}
                alt={match.profile.full_name}
                className="h-full w-full object-cover"
                fittingType="fill"
              />
            ) : (
              <span className="grid h-full w-full place-items-center bg-brand-gradient text-sm font-bold text-white">
                {initialsOf(match.profile.full_name)}
              </span>
            )}
          </span>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{match.profile.full_name}</p>
          <p className="truncate text-xs text-muted-foreground">Wants to message you · {timeAgo(match.createdAt)}</p>
        </div>
      </div>
      <div className="mt-2.5 flex gap-2">
        <Button size="sm" className="rounded-full bg-brand-gradient text-white" onClick={() => handle(true)} disabled={busy}>
          {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1.5 h-3.5 w-3.5" />} Accept
        </Button>
        <Button size="sm" variant="outline" className="rounded-full" onClick={() => handle(false)} disabled={busy}>
          <X className="mr-1.5 h-3.5 w-3.5" /> Decline
        </Button>
      </div>
    </li>
  );
}