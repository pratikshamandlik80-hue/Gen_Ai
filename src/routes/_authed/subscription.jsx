import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Receipt, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/app/EmptyState";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cancelSubscription, getBilling } from "@/lib/server/billing-fns";
import { formatDate, formatInr } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/subscription")({
  head: () => ({ meta: [{ title: "My subscription · HeartSync AI" }] }),
  component: SubscriptionPage,
});

function SubscriptionPage() {
  const queryClient = useQueryClient();
  const fetchBilling = useServerFn(getBilling);
  const cancel = useServerFn(cancelSubscription);

  const { data, isLoading } = useQuery({ queryKey: ["billing"], queryFn: () => fetchBilling() });
  const subscription = data?.subscription;
  const transactions = data?.transactions ?? [];
  const tier = data?.tier ?? "free";
  const plan = (data?.plans ?? []).find((p) => p.code === tier);

  const cancelMutation = useMutation({
    mutationFn: () => cancel(),
    onSuccess: (res) => {
      if (!res.ok) {
        toast.error("There's no active membership to cancel");
        return;
      }
      toast.success("Cancelled — premium stays active until the period ends");
      queryClient.invalidateQueries({ queryKey: ["billing"] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });

  if (isLoading) return <div className="h-[50vh] animate-pulse rounded-3xl bg-muted" />;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">My subscription</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your plan, billing and payment history.</p>
      </div>

      <div className="surface overflow-hidden">
        <div className="bg-brand-gradient px-5 py-6 text-white">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/80">Current plan</p>
          <div className="mt-1.5 flex items-end justify-between gap-3">
            <p className="font-display text-3xl">{plan?.name ?? "Free"}</p>
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide backdrop-blur">
              {subscription?.cancel_at_period_end ? "Ends soon" : subscription ? "Active" : "No subscription"}
            </span>
          </div>
          <p className="mt-2 text-sm text-white/85">
            {subscription
              ? `${formatInr(subscription.amount_inr)} · billed ${subscription.billing_cycle}`
              : "Free members get 10 likes a day and chat with every match."}
          </p>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">Started</p>
            <p className="mt-1 text-sm font-medium">{subscription ? formatDate(subscription.started_at) : "—"}</p>
          </div>
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground">
              {subscription?.cancel_at_period_end ? "Access ends" : "Renews"}
            </p>
            <p className="mt-1 text-sm font-medium">{subscription ? formatDate(subscription.current_period_end) : "—"}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border p-4">
          <Button asChild className="rounded-full bg-brand-gradient text-white">
            <Link to="/premium"><Crown className="mr-1.5 h-4 w-4" /> {tier === "free" ? "Upgrade" : "Change plan"}</Link>
          </Button>
          {subscription && !subscription.cancel_at_period_end && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="rounded-full">Cancel subscription</Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel your membership?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Premium features stay available until {formatDate(subscription.current_period_end)}. After that
                    your account returns to the free limits — nothing is deleted.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-full">Keep membership</AlertDialogCancel>
                  <AlertDialogAction className="rounded-full" onClick={() => cancelMutation.mutate()}>
                    Cancel at period end
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <div className="surface p-5">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Payment history</h2>
        </div>
        {transactions.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[0.65rem] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Plan</th>
                  <th className="py-2 pr-3 font-semibold">Amount</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-t border-border">
                    <td className="py-2.5 pr-3">{formatDate(tx.created_date)}</td>
                    <td className="py-2.5 pr-3 capitalize">{(tx.plan_code ?? "").replace("_", " ")}</td>
                    <td className="py-2.5 pr-3">{formatInr(tx.amount_inr)}</td>
                    <td className="py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[0.6rem] font-semibold uppercase ${
                        tx.status === "paid" ? "bg-green-500/15 text-green-600 dark:text-green-400" : "bg-muted text-muted-foreground"
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No payments yet" body="Your receipts will appear here after your first payment." />
        )}
      </div>

      <p className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Premium features are checked on the server for every request, so membership status can't be faked from the
        browser.
      </p>
    </div>
  );
}