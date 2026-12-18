import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Crown, Heart, MessageCircle, ShieldCheck, Sparkles, User } from "lucide-react";
import { base44 } from "@/api/base44Client";
import EmptyState from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { timeAgo } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/notifications")({
  head: () => ({ meta: [{ title: "Notifications · HeartSync AI" }] }),
  component: NotificationsPage,
});

const ICONS = {
  like: Heart,
  superlike: Sparkles,
  match: Sparkles,
  message: MessageCircle,
  profile: User,
  security: ShieldCheck,
  system: Bell,
  subscription: Crown,
};

function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await base44.entities.Notification.filter(
        { user_id: user.id },
        { sort: "-created_date", limit: 60 },
      );
      return Array.isArray(res) ? res : (res?.items ?? []);
    },
  });

  const notifications = data ?? [];
  const shown = tab === "unread" ? notifications.filter((n) => !n.is_read) : notifications;
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  async function markAll() {
    await base44.entities.Notification.updateMany(
      { user_id: user.id, is_read: false },
      { $set: { is_read: true } },
    );
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["badges"] });
  }

  async function open(notification) {
    if (!notification.is_read) {
      await base44.entities.Notification.update(notification.id, { is_read: true });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["badges"] });
    }
    if (notification.link) navigate({ to: notification.link });
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl">Notifications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount ? `${unreadCount} unread` : "You're all caught up"}
          </p>
        </div>
        <Button variant="outline" size="sm" className="rounded-full" onClick={markAll} disabled={!unreadCount}>
          <CheckCheck className="mr-1.5 h-3.5 w-3.5" /> Mark all read
        </Button>
      </div>

      <div className="mb-4 inline-flex rounded-full border border-border bg-card p-1">
        {[
          { key: "all", label: "All" },
          { key: "unread", label: `Unread${unreadCount ? ` (${unreadCount})` : ""}` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === item.key ? "bg-brand-gradient text-white" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />)}
        </div>
      ) : shown.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
          {shown.map((notification) => {
            const Icon = ICONS[notification.type] ?? Bell;
            return (
              <li key={notification.id}>
                <button
                  type="button"
                  onClick={() => open(notification)}
                  className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent ${
                    notification.is_read ? "" : "bg-primary/5"
                  }`}
                >
                  <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${notification.is_read ? "bg-muted text-muted-foreground" : "bg-primary/12 text-primary"}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${notification.is_read ? "font-medium" : "font-semibold"}`}>
                      {notification.title}
                    </span>
                    {notification.body && (
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{notification.body}</span>
                    )}
                    <span className="mt-1 block text-[0.65rem] text-muted-foreground">{timeAgo(notification.created_date)}</span>
                  </span>
                  {!notification.is_read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={Bell}
          title={tab === "unread" ? "No unread notifications" : "Nothing yet"}
          body="Likes, matches, messages and account alerts all land here."
        />
      )}
    </div>
  );
}