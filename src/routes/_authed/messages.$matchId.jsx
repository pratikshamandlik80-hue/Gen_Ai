import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft, Ban, Check, CheckCheck, Flag, ImagePlus, Loader2, MoreVertical, Send, ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import ReportDialog from "@/components/app/ReportDialog";
import EmptyState from "@/components/app/EmptyState";
import MessageRequestPanel from "@/components/app/MessageRequestPanel";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/AuthContext";
import { blockUser, getConversation, markConversationRead, sendMessage } from "@/lib/server/social-fns";
import { getTypingState, setTyping } from "@/lib/server/typing-fns";
import { formatTime, initialsOf, isOnline, timeAgo } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/messages/$matchId")({
  head: () => ({ meta: [{ title: "Chat · HeartSync AI" }] }),
  component: ChatPage,
});

function ChatPage() {
  const { matchId } = Route.useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fetchConvo = useServerFn(getConversation);
  const send = useServerFn(sendMessage);
  const markRead = useServerFn(markConversationRead);
  const block = useServerFn(blockUser);
  const ping = useServerFn(setTyping);
  const typingState = useServerFn(getTypingState);

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  const lastPing = useRef(0);

  const { data, isLoading } = useQuery({
    queryKey: ["conversation", matchId],
    queryFn: () => fetchConvo({ data: { matchId } }),
    // While a message request is pending, check back so it opens as soon as it's accepted.
    refetchInterval: (query) => (query.state.data?.canMessage ? false : 8000),
  });

  const { data: typing } = useQuery({
    queryKey: ["typing", matchId],
    queryFn: () => typingState({ data: { matchId } }),
    refetchInterval: 4000,
    enabled: Boolean(data?.ok),
  });

  useEffect(() => {
    if (data?.messages) setMessages(data.messages);
  }, [data?.messages]);

  useEffect(() => {
    if (!data?.ok) return;
    markRead({ data: { matchId } }).then(() => queryClient.invalidateQueries({ queryKey: ["badges"] }));
  }, [data?.ok, matchId]);

  useEffect(() => {
    const unsubscribe = base44.entities.Message.subscribe((event) => {
      const message = event.data;
      if (!message || message.match_id !== matchId) return;
      if (event.type === "create") {
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
        if (message.recipient_id === user?.id) {
          markRead({ data: { matchId } }).then(() => queryClient.invalidateQueries({ queryKey: ["badges"] }));
        }
      }
      if (event.type === "update") {
        setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, ...message } : m)));
      }
    });
    return unsubscribe;
  }, [matchId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, typing?.typing]);

  async function submit(event) {
    event.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setText("");
    try {
      const res = await send({ data: { matchId, content: value } });
      if (!res.ok) {
        setText(value);
        toast.error(
          res.reason === "rate_limited"
            ? "Slow down a moment — too many messages at once"
            : res.reason === "request_required"
              ? "Send a message request first"
              : "Message not sent",
        );
        return;
      }
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      queryClient.invalidateQueries({ queryKey: ["matches"] });
    } finally {
      setSending(false);
    }
  }

  async function uploadImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Send a JPG, PNG or WebP image");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Images must be under 5MB");
      return;
    }
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      const res = await send({ data: { matchId, imageUrl: file_url, content: "" } });
      if (res.ok) setMessages((prev) => [...prev, res.message]);
      else toast.error("Photo not sent");
    } catch (error) {
      toast.error(error?.message ?? "That upload did not work");
    } finally {
      setUploading(false);
    }
  }

  function handleTyping(value) {
    setText(value);
    const now = Date.now();
    if (now - lastPing.current > 2500) {
      lastPing.current = now;
      ping({ data: { matchId } });
    }
  }

  async function handleBlock() {
    const res = await block({ data: { userId: data.other.user_id } });
    if (res.ok) {
      toast.success("Member blocked");
      queryClient.invalidateQueries({ queryKey: ["conversation", matchId] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
    }
  }

  if (isLoading) {
    return <div className="mx-auto h-[70vh] w-full max-w-2xl animate-pulse rounded-3xl bg-muted" />;
  }

  if (!data?.ok) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="This conversation isn't available"
        body="Either it no longer exists or you're not part of it."
        action={<Button asChild className="rounded-full"><Link to="/messages">Back to messages</Link></Button>}
      />
    );
  }

  const other = data.other;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col">
      <div className="flex items-center gap-3 rounded-t-3xl border border-border bg-card px-3 py-3">
        <Link to="/messages" className="grid h-9 w-9 place-items-center rounded-full hover:bg-accent" aria-label="Back to messages">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Link to="/member/$userId" params={{ userId: other.user_id }} className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="relative">
            <span className="block h-10 w-10 overflow-hidden rounded-full bg-muted">
              {other.photos?.[0] ? (
                <Image src={other.photos[0]} alt={other.full_name} className="h-full w-full object-cover" fittingType="fill" />
              ) : (
                <span className="grid h-full w-full place-items-center bg-brand-gradient text-xs font-bold text-white">
                  {initialsOf(other.full_name)}
                </span>
              )}
            </span>
            {isOnline(other.last_active) && (
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-green-500" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{other.full_name}</span>
            <span className="block text-[0.7rem] text-muted-foreground">
              {typing?.typing ? "typing…" : isOnline(other.last_active) ? "Online now" : `Active ${timeAgo(other.last_active)}`}
            </span>
          </span>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger className="grid h-9 w-9 place-items-center rounded-full hover:bg-accent" aria-label="Chat options">
            <MoreVertical className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => setReportTarget(other)}>
              <Flag className="mr-2 h-4 w-4" /> Report
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleBlock} className="text-destructive focus:text-destructive">
              <Ban className="mr-2 h-4 w-4" /> Block
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="h-[calc(100svh-19rem)] min-h-[320px] space-y-2.5 overflow-y-auto border-x border-border bg-muted/30 px-3 py-4 sm:px-4">
        <p className="pb-2 text-center text-[0.65rem] text-muted-foreground">
          Connected {timeAgo(data.match.created_date)}. Be kind, and never share personal contact details too early.
        </p>
        {messages.map((message) => {
          const mine = message.sender_id === user?.id;
          return (
            <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
                  mine ? "rounded-br-md bg-brand-gradient text-white" : "rounded-bl-md border border-border bg-card"
                }`}
              >
                {message.image_url && (
                  <Image
                    src={message.image_url}
                    alt="Shared photo"
                    className="mb-1.5 max-h-64 w-full rounded-xl object-cover"
                    fittingType="fit"
                  />
                )}
                {message.content && <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>}
                <span className={`mt-1 flex items-center justify-end gap-1 text-[0.6rem] ${mine ? "text-white/70" : "text-muted-foreground"}`}>
                  {formatTime(message.created_date)}
                  {mine && (message.is_read ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
                </span>
              </div>
            </div>
          );
        })}
        {typing?.typing && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground"
                  style={{ animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {data.blocked ? (
        <div className="rounded-b-3xl border border-border bg-card px-4 py-5 text-center text-sm text-muted-foreground">
          You can't message this member because one of you has blocked the other.
        </div>
      ) : !data.canMessage ? (
        <MessageRequestPanel
          matchId={matchId}
          other={other}
          status={data.messageStatus}
          requestedByMe={data.requestedByMe}
          onChanged={() => queryClient.invalidateQueries({ queryKey: ["conversation", matchId] })}
        />
      ) : (
        <form onSubmit={submit} className="flex items-center gap-2 rounded-b-3xl border border-border bg-card px-2.5 py-2.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Send a photo"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={uploadImage} />
          <Input
            value={text}
            onChange={(e) => handleTyping(e.target.value)}
            placeholder={`Message ${other.full_name.split(" ")[0]}…`}
            maxLength={2000}
            className="h-10 border-0 bg-transparent focus-visible:ring-0"
          />
          <Button type="submit" size="icon" disabled={sending || !text.trim()} className="h-9 w-9 shrink-0 rounded-full bg-brand-gradient text-white">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      )}

      <ReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}