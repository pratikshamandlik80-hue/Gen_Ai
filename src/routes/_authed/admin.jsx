import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, BarChart3, Flag, HeartHandshake, QrCode, Shield, Users, Wallet } from "lucide-react";
import AdminConnections from "@/components/app/admin/AdminConnections";
import AdminInvite from "@/components/app/admin/AdminInvite";
import AdminMembers from "@/components/app/admin/AdminMembers";
import AdminOverview from "@/components/app/admin/AdminOverview";
import AdminPlans from "@/components/app/admin/AdminPlans";
import AdminReports from "@/components/app/admin/AdminReports";
import { useAuth } from "@/lib/AuthContext";
import { getAdminOverview } from "@/lib/server/admin-fns";
import { timeAgo } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/admin")({
  head: () => ({ meta: [{ title: "Admin · HeartSync AI" }] }),
  component: AdminPage,
});

const TABS = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "members", label: "Members", icon: Users },
  { key: "invite", label: "Invite", icon: QrCode },
  { key: "connections", label: "Connections", icon: HeartHandshake },
  { key: "reports", label: "Reports", icon: Flag },
  { key: "plans", label: "Plans & pricing", icon: Wallet },
  { key: "activity", label: "Activity", icon: Activity },
];

function AdminPage() {
  const { user, isLoadingAuth } = useAuth();
  const fetchOverview = useServerFn(getAdminOverview);
  const [tab, setTab] = useState("overview");

  const isAdmin = user?.role === "admin";
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => fetchOverview(),
    enabled: isAdmin,
    retry: false,
  });

  if (!isLoadingAuth && !isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-8 text-center">
        <Shield className="mx-auto h-7 w-7 text-muted-foreground" />
        <h1 className="mt-3 font-display text-2xl">Admin access only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This area is for platform administrators. If you need access, ask the app owner to make your account an admin.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
            <Shield className="h-3.5 w-3.5" /> Admin
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl">Platform control</h1>
          <p className="mt-1 text-sm text-muted-foreground">Members, connections, reports, memberships and pricing.</p>
        </div>
        <button type="button" onClick={() => refetch()} className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          Refresh data
        </button>
      </div>

      <div className="mb-5 flex gap-1.5 overflow-x-auto no-scrollbar">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === key ? "bg-brand-gradient text-white" : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-3xl bg-muted" />)}
        </div>
      ) : isError ? (
        <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          The admin data could not be loaded. Refresh to try again.
        </div>
      ) : data ? (
        <>
          {tab === "overview" && <AdminOverview data={data} />}
          {tab === "members" && <AdminMembers data={data} onChanged={refetch} />}
          {tab === "invite" && <AdminInvite />}
          {tab === "connections" && <AdminConnections data={data} onChanged={refetch} />}
          {tab === "reports" && <AdminReports data={data} onChanged={refetch} />}
          {tab === "plans" && <AdminPlans data={data} onChanged={refetch} />}
          {tab === "activity" && (
            <div className="space-y-2">
              {data.logs.length ? (
                data.logs.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3">
                    <div>
                      <p className="text-sm font-medium capitalize">{log.action.replace(/_/g, " ")}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.actor_email} {log.details ? `· ${log.details}` : ""}
                      </p>
                    </div>
                    <span className="text-[0.65rem] text-muted-foreground">{timeAgo(log.created_date)}</span>
                  </div>
                ))
              ) : (
                <p className="rounded-3xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
                  No admin activity recorded yet.
                </p>
              )}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}