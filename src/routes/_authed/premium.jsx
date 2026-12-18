import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBilling } from "@/lib/server/billing-fns";
import { formatInr } from "@/lib/profile-utils";

export const Route = createFileRoute("/_authed/premium")({
  head: () => ({ meta: [{ title: "Premium memberships · HeartSync AI" }] }),
  component: PremiumPage,
});

const CYCLES = [
  { key: "monthly", label: "Monthly", field: "price_monthly", months: 1 },
  { key: "quarterly", label: "3 months", field: "price_quarterly", months: 3 },
  { key: "yearly", label: "12 months", field: "price_yearly", months: 12 },
];

function PremiumPage() {
  const navigate = useNavigate();
  const fetchBilling = useServerFn(getBilling);
  const [cycle, setCycle] = useState("monthly");
  const { data, isLoading } = useQuery({ queryKey: ["billing"], queryFn: () => fetchBilling() });

  const plans = data?.plans ?? [];
  const tier = data?.tier ?? "free";
  const activeCycle = CYCLES.find((c) => c.key === cycle);

  function subscribe(plan) {
    navigate({ to: "/checkout", search: { plan: plan.code, cycle } });
  }

  return (
    <div>
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-primary">
          <Crown className="h-3 w-3" /> Memberships
        </span>
        <h1 className="mt-4 font-display text-3xl sm:text-5xl">
          More matches, <span className="text-gradient italic">less waiting</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Free members can date here properly. Premium is for when you want to see everyone who liked you, like
          without limits, and be seen first.
        </p>
      </div>

      <div className="mt-7 flex justify-center">
        <div className="inline-flex rounded-full border border-border bg-card p-1">
          {CYCLES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCycle(c.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                cycle === c.key ? "bg-brand-gradient text-white" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mx-auto mt-6 max-w-xl rounded-2xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
        <span className="font-semibold text-amber-600 dark:text-amber-400">Checkout isn't live yet.</span> No payment
        provider is connected, so premium can't be bought here right now. Everything free stays free, and the site
        owner can grant a membership directly from the admin dashboard.
      </p>

      {isLoading ? (
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-96 animate-pulse rounded-3xl bg-muted" />)}
        </div>
      ) : (
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => {
            const isFree = plan.code === "free";
            const price = plan[activeCycle.field] ?? 0;
            const isCurrent = tier === plan.code;
            const perMonth = price && activeCycle.months > 1 ? Math.round(price / activeCycle.months) : price;

            return (
              <div
                key={plan.code}
                className={`relative flex flex-col rounded-3xl border p-6 ${
                  plan.recommended
                    ? "border-primary/50 bg-card shadow-[0_30px_80px_-50px_rgba(255,64,129,0.9)]"
                    : "border-border bg-card"
                }`}
              >
                {plan.recommended && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-gradient px-3 py-1 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-white">
                    Recommended
                  </span>
                )}
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">{plan.name}</h2>
                  {isCurrent && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
                      Current
                    </span>
                  )}
                </div>
                <p className="mt-1 min-h-[2.5rem] text-xs leading-relaxed text-muted-foreground">{plan.tagline}</p>

                <div className="mt-4">
                  <p className="font-display text-4xl leading-none">{isFree ? "Free" : formatInr(price)}</p>
                  {!isFree && (
                    <p className="mt-1.5 text-[0.7rem] text-muted-foreground">
                      for {activeCycle.label.toLowerCase()}
                      {activeCycle.months > 1 && ` · ${formatInr(perMonth)}/month`}
                    </p>
                  )}
                </div>

                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features?.map((feature) => (
                    <li key={feature} className="flex gap-2 text-[0.82rem] leading-snug">
                      <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${plan.recommended ? "text-primary" : "text-secondary"}`} />
                      <span className="text-foreground/85">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6">
                  {isFree ? (
                    <Button asChild variant="outline" className="w-full rounded-full">
                      <Link to="/discover">Start discovering</Link>
                    </Button>
                  ) : isCurrent ? (
                    <Button asChild variant="outline" className="w-full rounded-full">
                      <Link to="/subscription">Manage membership</Link>
                    </Button>
                  ) : (
                    <Button
                      onClick={() => subscribe(plan)}
                      className={`w-full rounded-full ${plan.recommended ? "bg-brand-gradient text-white" : ""}`}
                    >
                      Choose {plan.name}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-12 overflow-hidden rounded-3xl border border-border">
        <div className="grid grid-cols-4 bg-muted/60 px-4 py-3 text-[0.65rem] font-bold uppercase tracking-wide text-muted-foreground">
          <span>What you get</span>
          <span className="text-center">Free</span>
          <span className="text-center text-primary">Premium</span>
          <span className="text-center">Premium Plus</span>
        </div>
        {[
          { label: "Daily likes", values: ["10", "Unlimited", "Unlimited"] },
          { label: "Super Likes per day", values: ["1", "5", "10"] },
          { label: "See who liked you", values: [false, true, true] },
          { label: "Advanced filters", values: [false, true, true] },
          { label: "Undo a pass", values: [false, true, true] },
          { label: "Profile boost", values: [false, true, true] },
          { label: "Priority visibility", values: [false, true, true] },
          { label: "Premium badge", values: [false, true, true] },
        ].map((row) => (
          <div key={row.label} className="grid grid-cols-4 items-center border-t border-border px-4 py-3 text-xs">
            <span className="font-medium">{row.label}</span>
            {row.values.map((value, i) => (
              <span key={i} className="text-center">
                {value === true ? (
                  <Check className="mx-auto h-3.5 w-3.5 text-primary" />
                ) : value === false ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <span className="font-medium">{value}</span>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {[
          { q: "Can I cancel any time?", a: "Yes. Cancel from My subscription and Premium stays active until the end of the period you paid for." },
          { q: "Does Premium hide me from anyone?", a: "No. Premium changes what you can see and how often you're shown first — never who can find you." },
          { q: "Are prices in INR?", a: "Yes, all prices are in Indian rupees and shown before you pay." },
          { q: "What happens when it ends?", a: "Your account stays exactly as it is and reverts to the free limits — nothing is deleted." },
        ].map((item) => (
          <div key={item.q} className="rounded-3xl border border-border bg-card p-5">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> {item.q}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}