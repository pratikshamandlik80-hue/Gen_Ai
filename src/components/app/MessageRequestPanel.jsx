import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Clock, Loader2, Lock, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { requestMessageToUser, respondToMessageRequest } from "@/lib/server/social-fns";

export default function MessageRequestPanel({ matchId, other, status, requestedByMe, onChanged }) {
  const request = useServerFn(requestMessageToUser);
  const respond = useServerFn(respondToMessageRequest);
  const [busy, setBusy] = useState(false);

  const firstName = (other?.full_name ?? "this member").split(" ")[0];

  async function run(fn, successMessage) {
    setBusy(true);
    try {
      const res = await fn();
      if (!res.ok) {
        toast.error(res.reason === "declined" ? "This member declined message requests" : "That did not work");
        return;
      }
      if (successMessage) toast.success(successMessage);
      onChanged?.();
    } finally {
      setBusy(false);
    }
  }

  if (status === "declined") {
    return (
      <div className="rounded-b-3xl border border-border bg-card px-4 py-5 text-center text-sm text-muted-foreground">
        The message request for this match was declined, so chatting stays closed.
      </div>
    );
  }

  if (status === "requested" && requestedByMe) {
    return (
      <div className="rounded-b-3xl border border-border bg-card px-4 py-5 text-center">
        <Clock className="mx-auto h-5 w-5 text-secondary" />
        <p className="mt-2 text-sm font-semibold">Request sent to {firstName}</p>
        <p className="mt-1 text-xs text-muted-foreground">You can message each other as soon as {firstName} accepts.</p>
      </div>
    );
  }

  if (status === "requested") {
    return (
      <div className="rounded-b-3xl border border-border bg-card px-4 py-5 text-center">
        <p className="text-sm font-semibold">{firstName} wants to message you</p>
        <p className="mt-1 text-xs text-muted-foreground">Accept to open the chat, or decline if you'd rather not.</p>
        <div className="mt-3 flex justify-center gap-2">
          <Button
            size="sm"
            className="rounded-full bg-brand-gradient text-white"
            disabled={busy}
            onClick={() => run(() => respond({ data: { matchId, accept: true } }), "Chat opened")}
          >
            {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1.5 h-3.5 w-3.5" />} Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            disabled={busy}
            onClick={() => run(() => respond({ data: { matchId, accept: false } }))}
          >
            <X className="mr-1.5 h-3.5 w-3.5" /> Decline
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-b-3xl border border-border bg-card px-4 py-5 text-center">
      <Lock className="mx-auto h-5 w-5 text-secondary" />
      <p className="mt-2 text-sm font-semibold">Send a request to start chatting</p>
      <p className="mt-1 text-xs text-muted-foreground">
        You matched with {firstName}. They need to accept your request before you can message each other.
      </p>
      <Button
        size="sm"
        className="mt-3 rounded-full bg-brand-gradient text-white"
        disabled={busy}
        onClick={() => run(() => request({ data: { userId: other.user_id } }), "Request sent")}
      >
        {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Send className="mr-1.5 h-3.5 w-3.5" />} Request to message
      </Button>
    </div>
  );
}