import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBilling, startCheckout } from "@/lib/server/billing-fns";
import { formatInr } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/checkout")({
  head: () => ({ meta: [{ title: "Checkout · HeartSync AI" }] }),
  validateSearch: (search) => ({
    plan: search.plan ?? "premium",
    cycle: search.cycle ?? "monthly",
  }),
  component: CheckoutPage,
});

const CYCLE_LABEL = { monthly: "1 month", quarterly: "3 months", yearly: "12 months" };

function CheckoutPage() {
  const { plan: planCode, cycle } = Route.useSearch();
  const fetchBilling = useServerFn(getBilling);
  const checkout = useServerFn(startCheckout);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data } = useQuery({ queryKey: ["billing"], queryFn: () => fetchBilling() });
  const plan = (data?.plans ?? []).find((p) => p.code === planCode);
  const amount = plan?.[`price_${cycle}`] ?? 0;

  async function pay() {
    setBusy(true);
    try {
      const res = await checkout({ data: { planCode: planCode, cycle } });
      setResult(res);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <Link to="/premium" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to plans
      </Link>

      <h1 className="font-display text-3xl">Checkout</h1>
      <p className="mt-1 text-sm text-muted-foreground">Review your membership before paying.</p>

      <div className="surface mt-6 divide-y divide-border">
        <div className="flex items-center justify-between p-5">
          <div>
            <p className="text-sm font-semibold">{plan?.name ?? "Premium"} membership</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Billed once for {CYCLE_LABEL[cycle] ?? cycle}</p>
          </div>
          <p className="font-display text-2xl">{formatInr(amount)}</p>
        </div>
        <div className="flex items-center justify-between p-5 text-sm">
          <span className="text-muted-foreground">Total due today</span>
          <span className="font-semibold">{formatInr(amount)}</span>
        </div>
      </div>

      <div className="mt-5 rounded-3xl border border-amber-500/40 bg-amber-500/5 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
          <AlertCircle className="h-4 w-4" /> Payments are not connected yet
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          No payment provider is configured for this app, so nothing can be charged and no membership can be
          activated from this page. Premium access is only ever granted after a payment provider confirms a real
          payment — this app will not pretend a payment went through.
        </p>
        <div className="mt-3 rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-semibold">What the app owner needs to configure</p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
            <li>Connect a payment provider (Stripe) in the app dashboard under Integrations → Payments.</li>
            <li>Keep the provider's secret key in dashboard secrets — never in the app's front-end code.</li>
            <li>Add a webhook so a completed payment flips the membership to active automatically.</li>
          </ol>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Until that's done, memberships can only be granted from the admin dashboard. Nothing on this page can
            take a payment.
          </p>
        </div>
        <Button className="mt-4 w-full rounded-full" variant="outline" onClick={pay} disabled={busy}>
          {busy ? "Checking…" : "Check payment configuration"}
        </Button>
        {result?.reason === "payments_not_configured" && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            <Lock className="h-3.5 w-3.5" /> Confirmed: no payment provider is connected. You have not been charged.
          </p>
        )}
      </div>

      <p className="mt-5 flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Card details are never stored on HeartSync AI. Memberships are verified on the server before any premium
        feature unlocks.
      </p>
    </div>
  );
}