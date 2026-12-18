import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bell, Crown, Flame, Heart, LayoutDashboard, LogOut, MessageCircle, Settings, Shield, Sparkles, User,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Logo } from "@/components/brand/Logo";
import ThemeToggle from "@/components/site/ThemeToggle";
import { useAuth } from "@/lib/AuthContext";
import { useMyProfile } from "@/hooks/useMyProfile";
import { initialsOf } from "@/lib/profile-utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/discover", label: "Discover", icon: Flame },
  { to: "/matches", label: "Matches", icon: Heart },
  { to: "/messages", label: "Messages", icon: MessageCircle, badge: "messages" },
  { to: "/likes", label: "Likes", icon: Sparkles },
  { to: "/premium", label: "Premium", icon: Crown },
  { to: "/my-profile", label: "My profile", icon: User },
  { to: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
  { to: "/settings", label: "Settings", icon: Settings },
];

const TABS = [
  { to: "/discover", label: "Discover", icon: Flame },
  { to: "/matches", label: "Matches", icon: Heart },
  { to: "/messages", label: "Chats", icon: MessageCircle, badge: "messages" },
  { to: "/likes", label: "Likes", icon: Sparkles },
  { to: "/my-profile", label: "Profile", icon: User },
];

function useBadges(userId) {
  const { data } = useQuery({
    queryKey: ["badges", userId],
    enabled: Boolean(userId),
    refetchInterval: 25000,
    queryFn: async () => ({
      notifications: await base44.entities.Notification.count({ user_id: userId, is_read: false }),
      messages: await base44.entities.Message.count({ recipient_id: userId, is_read: false }),
    }),
  });
  return data ?? { notifications: 0, messages: 0 };
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { data } = useMyProfile();
  const badges = useBadges(user?.id);
  const [scrolled, setScrolled] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const profile = data?.profile;
  const tier = data?.membership?.tier ?? "free";
  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-card/50 px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo />
        </div>

        <nav className="mt-8 flex-1 space-y-1 overflow-y-auto" aria-label="App">
          {NAV.map(({ to, label, icon: Icon, badge }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary" }}
            >
              <Icon className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.9} />
              <span className="flex-1">{label}</span>
              {badge && badges[badge] > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-gradient px-1.5 text-[0.65rem] font-bold text-white">
                  {badges[badge] > 9 ? "9+" : badges[badge]}
                </span>
              )}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              className="mt-2 flex items-center gap-3 rounded-2xl border border-dashed border-border px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-secondary/10 text-secondary" }}
            >
              <Shield className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.9} />
              Admin
            </Link>
          )}
        </nav>

        <div className="mt-4 rounded-2xl border border-border bg-background/60 p-3">
          {tier === "free" ? (
            <Link to="/premium" className="block">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                <Crown className="h-3.5 w-3.5" /> Go Premium
              </p>
              <p className="mt-1 text-[0.72rem] leading-snug text-muted-foreground">
                Unlimited likes, see who liked you, and advanced filters.
              </p>
            </Link>
          ) : (
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-secondary">
              <Crown className="h-3.5 w-3.5" /> {tier === "premium_plus" ? "Premium Plus" : "Premium"}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Link to="/my-profile" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl p-1.5 hover:bg-accent">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-white">
              {initialsOf(profile?.full_name ?? user?.full_name ?? "You")}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{profile?.full_name ?? "Your profile"}</span>
              <span className="block truncate text-[0.7rem] text-muted-foreground">{user?.email}</span>
            </span>
          </Link>
          <ThemeToggle className="shrink-0 border-border text-muted-foreground" />
        </div>

        <button
          type="button"
          onClick={logout}
          className="mt-3 flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </aside>

      <div className="lg:pl-64">
        <header
          className={`sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border px-4 transition-colors lg:px-8 ${
            scrolled ? "glass" : "bg-background"
          }`}
        >
          <div className="lg:hidden">
            <Logo showWord={false} />
          </div>
          <p className="hidden text-sm font-medium text-muted-foreground lg:block">
            {NAV.find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`))?.label ?? "HeartSync AI"}
          </p>
          <div className="flex items-center gap-1.5">
            <ThemeToggle className="border-border text-muted-foreground lg:hidden" />
            <Link
              to="/notifications"
              className="relative grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="h-[1.15rem] w-[1.15rem]" />
              {badges.notifications > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
              )}
            </Link>
            <Link
              to="/my-profile"
              className="grid h-9 w-9 place-items-center rounded-full bg-brand-gradient text-[0.7rem] font-bold text-white"
              aria-label="My profile"
            >
              {initialsOf(profile?.full_name ?? user?.full_name ?? "You")}
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border glass pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Mobile">
        <div className="mx-auto flex max-w-md items-stretch justify-between px-2">
          {TABS.map(({ to, label, icon: Icon, badge }) => (
            <Link
              key={to}
              to={to}
              className="relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[0.65rem] font-medium text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <span className="relative">
                <Icon className="h-[1.35rem] w-[1.35rem]" strokeWidth={1.9} />
                {badge && badges[badge] > 0 && (
                  <span className="absolute -right-2 -top-1 h-2 w-2 rounded-full bg-primary" />
                )}
              </span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}