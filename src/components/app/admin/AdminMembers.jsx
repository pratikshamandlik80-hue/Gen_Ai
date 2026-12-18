import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MoreVertical, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  adminCancelSubscription, adminGrantSubscription, adminMakeAdmin, adminRemoveAdmin, adminSetSuspended,
} from "@/lib/server/admin-fns";
import { useAuth } from "@/lib/AuthContext";
import { formatDate } from "@/lib/profile-utils";

export default function AdminMembers({ data, onChanged }) {
  const grant = useServerFn(adminGrantSubscription);
  const cancel = useServerFn(adminCancelSubscription);
  const suspend = useServerFn(adminSetSuspended);
  const makeAdmin = useServerFn(adminMakeAdmin);
  const removeAdmin = useServerFn(adminRemoveAdmin);
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(null);

  const members = data.members.filter((m) =>
    `${m.full_name} ${m.email} ${m.city}`.toLowerCase().includes(query.toLowerCase()),
  );

  async function run(key, fn, successMessage) {
    setBusy(key);
    try {
      const res = await fn();
      if (!res?.ok) {
        toast.error(
          res?.reason === "no_profile"
            ? "This member has no profile yet"
            : res?.reason === "self"
              ? "You cannot change your own admin rights"
              : "That action could not be completed",
        );
        return;
      }
      toast.success(successMessage);
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email or city" className="h-10 pl-9" />
      </div>

      <div className="overflow-x-auto rounded-3xl border border-border">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="bg-muted/60 text-[0.62rem] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-semibold">Member</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
              <th className="px-4 py-3 font-semibold">Plan</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Last active</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} className="border-t border-border">
                <td className="px-4 py-3">
                  <p className="font-medium">{member.full_name}</p>
                  <p className="text-muted-foreground">{member.email}</p>
                  {member.city && <p className="text-[0.65rem] text-muted-foreground">{member.city}</p>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(member.joined)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase ${
                    member.tier === "free" ? "bg-muted text-muted-foreground" : "bg-primary/12 text-primary"
                  }`}>
                    {member.tier.replace("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {member.suspended ? (
                    <span className="rounded-full bg-destructive/12 px-2 py-0.5 text-[0.6rem] font-semibold uppercase text-destructive">Suspended</span>
                  ) : member.onboarding ? (
                    <span className="text-muted-foreground">Active</span>
                  ) : (
                    <span className="text-muted-foreground">Incomplete</span>
                  )}
                  {member.role === "admin" && <span className="ml-1.5 text-[0.6rem] font-semibold uppercase text-secondary">Admin</span>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{member.lastActive ? formatDate(member.lastActive) : "—"}</td>
                <td className="px-4 py-3 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Member actions">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem asChild disabled={!member.hasProfile}>
                        <Link to="/member/$userId" params={{ userId: member.id }} className="cursor-pointer">
                          View full profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Membership</DropdownMenuLabel>
                      <DropdownMenuItem
                        disabled={busy === member.id || !member.hasProfile}
                        onClick={() => run(member.id, () => grant({ data: { userId: member.id, planCode: "premium", cycle: "monthly" } }), "Premium granted for 1 month")}
                      >
                        Grant Premium · 1 month
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={busy === member.id || !member.hasProfile}
                        onClick={() => run(member.id, () => grant({ data: { userId: member.id, planCode: "premium_plus", cycle: "monthly" } }), "Premium Plus granted for 1 month")}
                      >
                        Grant Premium Plus · 1 month
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={busy === member.id || member.tier === "free"}
                        onClick={() => run(member.id, () => cancel({ data: { userId: member.id } }), "Membership cancelled")}
                      >
                        Cancel membership
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">Account</DropdownMenuLabel>
                      <DropdownMenuItem
                        disabled={busy === member.id || member.role === "admin"}
                        onClick={() => run(member.id, () => makeAdmin({ data: { userId: member.id } }), "Member is now an admin")}
                      >
                        Make admin
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={busy === member.id || member.role !== "admin" || member.id === user?.id}
                        onClick={() => run(member.id, () => removeAdmin({ data: { userId: member.id } }), "Admin access removed")}
                        className="text-destructive focus:text-destructive"
                      >
                        Remove admin access
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={busy === member.id || !member.hasProfile || member.role === "admin"}
                        onClick={() => run(member.id, () => suspend({ data: { userId: member.id, suspended: true, reason: "Violated community guidelines" } }), "Account suspended")}
                        className="text-destructive focus:text-destructive"
                      >
                        Suspend account
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={busy === member.id || !member.hasProfile || !member.suspended}
                        onClick={() => run(member.id, () => suspend({ data: { userId: member.id, suspended: false } }), "Account reinstated")}
                      >
                        Reinstate account
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!members.length && <p className="py-6 text-center text-sm text-muted-foreground">No members match that search.</p>}
    </div>
  );
}