import { Banknote, Crown, Flag, Sparkles, UserCheck, Users } from "lucide-react";
import StatTile from "@/components/app/StatTile";
import { formatInr } from "@/lib/profile-utils";

export default function AdminOverview({ data }) {
  const max = Math.max(1, ...data.signupsByDay.map((d) => d.count));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Members" value={data.stats.totalUsers} icon={Users} />
        <StatTile label="Active 30d" value={data.stats.activeUsers} icon={UserCheck} accent="secondary" />
        <StatTile label="Matches" value={data.stats.matches} icon={Sparkles} />
        <StatTile label="Open reports" value={data.stats.openReports} icon={Flag} accent="secondary" />
        <StatTile label="Subscriptions" value={data.stats.activeSubscriptions} icon={Crown} />
        <StatTile label="Revenue (mo)" value={formatInr(data.stats.monthlyRevenue)} icon={Banknote} accent="secondary" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="surface p-5">
          <p className="text-sm font-semibold">New members · last 7 days</p>
          <div className="mt-6 flex h-40 items-end gap-2">
            {data.signupsByDay.map((day) => (
              <div key={day.label} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[0.65rem] font-semibold text-muted-foreground">{day.count}</span>
                <div
                  className="w-full rounded-t-lg bg-brand-gradient transition-all"
                  style={{ height: `${Math.max(6, (day.count / max) * 100)}%` }}
                />
                <span className="text-[0.6rem] text-muted-foreground">{day.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="surface p-5">
          <p className="text-sm font-semibold">Platform activity</p>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li className="flex justify-between"><span className="text-muted-foreground">Profiles completed</span><span className="font-medium">{data.stats.completedProfiles}</span></li>
            <li className="flex justify-between"><span className="text-muted-foreground">Premium members</span><span className="font-medium">{data.stats.premiumMembers}</span></li>
            <li className="flex justify-between"><span className="text-muted-foreground">Suspended</span><span className="font-medium">{data.stats.suspended}</span></li>
            <li className="flex justify-between"><span className="text-muted-foreground">Total likes</span><span className="font-medium">{data.stats.likes}</span></li>
            <li className="flex justify-between"><span className="text-muted-foreground">Messages sent</span><span className="font-medium">{data.stats.messages}</span></li>
            <li className="flex justify-between border-t border-border pt-2.5"><span className="text-muted-foreground">Revenue all time</span><span className="font-semibold">{formatInr(data.stats.totalRevenue)}</span></li>
          </ul>
          {!data.paymentsConfigured && (
            <p className="mt-4 rounded-xl bg-amber-500/10 px-3 py-2 text-[0.7rem] leading-relaxed text-amber-600 dark:text-amber-400">
              No payment provider is connected, so real revenue cannot be collected yet. Complimentary memberships
              granted here are recorded at ₹0.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}