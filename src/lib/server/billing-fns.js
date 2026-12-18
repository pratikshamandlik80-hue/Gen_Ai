import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { asArray, notify, resolveMembership } from "@/lib/server/core";

export const getBilling = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const [plansRes, membership, transactions] = await Promise.all([
      sr.entities.PremiumPlan.filter({ active: true }, { limit: 20, sort: "sort_order" }),
      resolveMembership(sr, userId),
      sr.entities.PaymentTransaction.filter({ user_id: userId }, { limit: 50, sort: "-created_date" }),
    ]);

    return {
      plans: asArray(plansRes),
      tier: membership.tier,
      subscription: membership.subscription,
      transactions: asArray(transactions),
      paymentsConfigured: false,
    };
  });

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      planCode: z.enum(["premium", "premium_plus"]),
      cycle: z.enum(["monthly", "quarterly", "yearly"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const plan = asArray(await sr.entities.PremiumPlan.filter({ code: data.planCode }, { limit: 1 }))[0];
    if (!plan) return { ok: false, reason: "unknown_plan" };

    // No payment provider is connected yet, so no subscription is created and no
    // premium access is granted. The UI shows exactly what the owner must configure.
    return {
      ok: false,
      reason: "payments_not_configured",
      plan: { code: plan.code, name: plan.name },
      amount: data.cycle === "monthly" ? plan.price_monthly : data.cycle === "quarterly" ? plan.price_quarterly : plan.price_yearly,
      cycle: data.cycle,
    };
  });

export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const subs = asArray(
      await sr.entities.Subscription.filter({ user_id: userId, status: "active" }, { limit: 5, sort: "-created_date" }),
    );
    if (!subs.length) return { ok: false, reason: "no_active_subscription" };

    const sub = subs[0];
    await sr.entities.Subscription.update(sub.id, {
      cancel_at_period_end: true,
      canceled_at: new Date().toISOString(),
    });

    await notify(sr, {
      userId,
      type: "subscription",
      title: "Your membership will end at the close of this period",
      body: sub.current_period_end
        ? `Premium stays active until ${new Date(sub.current_period_end).toLocaleDateString("en-IN")}.`
        : "You can resubscribe any time.",
      link: "/subscription",
    });

    return { ok: true };
  });