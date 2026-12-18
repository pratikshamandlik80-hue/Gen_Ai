import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminReviewReport } from "@/lib/server/admin-fns";
import { formatDate } from "@/lib/profile-utils";

const STATUS_STYLES = {
  open: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  reviewing: "bg-secondary/15 text-secondary",
  resolved: "bg-green-500/15 text-green-600 dark:text-green-400",
  dismissed: "bg-muted text-muted-foreground",
};

export default function AdminReports({ data, onChanged }) {
  const review = useServerFn(adminReviewReport);
  const [busy, setBusy] = useState(null);

  async function act(report, status, suspendUser = false) {
    setBusy(report.id);
    try {
      const res = await review({ data: { reportId: report.id, status, suspendUser, note: "" } });
      if (!res.ok) {
        toast.error("Could not update that report");
        return;
      }
      toast.success(suspendUser ? "Report resolved and account suspended" : `Report marked ${status}`);
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  if (!data.reports.length) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-border py-14 text-center">
        <Flag className="h-6 w-6 text-muted-foreground" />
        <p className="mt-3 text-sm font-medium">No reports</p>
        <p className="mt-1 text-xs text-muted-foreground">Member reports will appear here for review.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.reports.map((report) => {
        const reported = data.members.find((m) => m.id === report.reported_user_id);
        return (
          <div key={report.id} className="rounded-3xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold capitalize">
                  {report.reason}
                  {report.source === "pass" && (
                    <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[0.6rem] font-semibold uppercase text-secondary">
                      Sent from Discover
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {reported?.full_name ?? report.reported_name ?? "Member"} · reported {formatDate(report.created_date)}
                </p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase ${STATUS_STYLES[report.status] ?? ""}`}>
                {report.status}
              </span>
            </div>

            {report.details && <p className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">{report.details}</p>}
            {report.admin_note && <p className="mt-2 text-xs text-muted-foreground">Note: {report.admin_note}</p>}

            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="rounded-full" disabled={busy === report.id} onClick={() => act(report, "reviewing")}>
                Mark reviewing
              </Button>
              <Button size="sm" variant="outline" className="rounded-full" disabled={busy === report.id} onClick={() => act(report, "dismissed")}>
                Dismiss
              </Button>
              <Button size="sm" className="rounded-full bg-green-600 text-white hover:bg-green-700" disabled={busy === report.id} onClick={() => act(report, "resolved")}>
                Resolve
              </Button>
              {reported && (
                <Button size="sm" variant="destructive" className="rounded-full" disabled={busy === report.id} onClick={() => act(report, "resolved", true)}>
                  Resolve &amp; suspend member
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}