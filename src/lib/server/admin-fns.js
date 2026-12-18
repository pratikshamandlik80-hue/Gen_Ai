import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { asArray, getProfileByUserId, notify } from "@/lib/server/core";

function assertAdmin(context) {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("Admin access required"), { status: 403 });
  }
}

async function logAction(sr, context, action, targetUserId, details) {
  await sr.entities.AdminLog.create({
    actor_id: context.user.id,
    actor_email: context.user.email,
    action,
    target_user_id: targetUserId ?? "",
    details: details ?? "",
  });
}

const cycleMonths = { monthly: 1, quarterly: 3, yearly: 12 };

export const getAdminOverview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    const [usersRes, profilesRes, reportsRes, subsRes, txRes, plansRes, logsRes] = await Promise.all([
      sr.entities.User.list(),
      sr.entities.UserProfile.list({ limit: 500 }),
      sr.entities.Report.filter({}, { limit: 100, sort: "-created_date" }),
      sr.entities.Subscription.filter({}, { limit: 300, sort: "-created_date" }),
      sr.entities.PaymentTransaction.filter({}, { limit: 300, sort: "-created_date" }),
      sr.entities.PremiumPlan.filter({}, { limit: 20, sort: "sort_order" }),
      sr.entities.AdminLog.filter({}, { limit: 20, sort: "-created_date" }),
    ]);

    const users = asArray(usersRes);
    const profiles = asArray(profilesRes);
    const reports = asArray(reportsRes);
    const subscriptions = asArray(subsRes);
    const transactions = asArray(txRes);

    const now = Date.now();
    const activeSubs = subscriptions.filter(
      (s) => s.status === "active" && s.current_period_end && new Date(s.current_period_end).getTime() > now,
    );
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const paid = transactions.filter((t) => t.status === "paid");
    const monthlyRevenue = paid
      .filter((t) => new Date(t.created_date) >= monthStart)
      .reduce((sum, t) => sum + (t.amount_inr ?? 0), 0);
    const totalRevenue = paid.reduce((sum, t) => sum + (t.amount_inr ?? 0), 0);

    const [matchCount, likeCount, messageCount] = await Promise.all([
      sr.entities.Match.count({ origin: { $ne: "message_request" } }),
      sr.entities.Like.count({}),
      sr.entities.Message.count({}),
    ]);

    const profileByUser = new Map(profiles.map((p) => [p.user_id, p]));
    const subByUser = new Map(activeSubs.map((s) => [s.user_id, s]));
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;

    const members = users.map((u) => {
      const profile = profileByUser.get(u.id) ?? null;
      const sub = subByUser.get(u.id) ?? null;
      return {
        id: u.id,
        email: u.email,
        full_name: profile?.full_name || u.full_name || "Member",
        role: u.role,
        joined: u.created_date,
        city: profile?.city ?? "",
        gender: profile?.gender ?? "",
        suspended: Boolean(profile?.suspended),
        onboarding: Boolean(profile?.onboarding_complete),
        tier: sub?.plan_code ?? "free",
        lastActive: profile?.last_active ?? null,
        active: profile?.last_active ? now - new Date(profile.last_active).getTime() < thirtyDays : false,
        hasProfile: Boolean(profile),
      };
    });

    const [matchesRes, likesRes] = await Promise.all([
      sr.entities.Match.filter({}, { limit: 300, sort: "-created_date" }),
      sr.entities.Like.filter({}, { limit: 500, sort: "-created_date" }),
    ]);

    const connections = {
      // Only real mutual matches here: chat-only threads stay private to the two members.
      matches: asArray(matchesRes)
        .filter((m) => (m.origin ?? "match") === "match")
        .map((m) => ({
          id: m.id,
          a: m.user_a_id,
          b: m.user_b_id,
          at: m.created_date,
          messageStatus: m.message_status ?? "none",
        })),
      likes: asArray(likesRes).map((l) => ({
        id: l.id,
        from: l.from_user_id,
        to: l.to_user_id,
        type: l.type,
        note: l.note ?? "",
        at: l.created_date,
      })),
    };

    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      day.setHours(0, 0, 0, 0);
      const next = new Date(day.getTime() + 24 * 60 * 60 * 1000);
      days.push({
        label: day.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        count: users.filter((u) => new Date(u.created_date) >= day && new Date(u.created_date) < next).length,
      });
    }

    return {
      stats: {
        totalUsers: users.length,
        activeUsers: members.filter((m) => m.active).length,
        completedProfiles: members.filter((m) => m.onboarding).length,
        suspended: members.filter((m) => m.suspended).length,
        matches: matchCount,
        likes: likeCount,
        messages: messageCount,
        openReports: reports.filter((r) => r.status === "open" || r.status === "reviewing").length,
        activeSubscriptions: activeSubs.length,
        premiumMembers: members.filter((m) => m.tier !== "free").length,
        monthlyRevenue,
        totalRevenue,
      },
      members,
      reports,
      connections,
      plans: asArray(plansRes),
      logs: asArray(logsRes),
      signupsByDay: days,
      paymentsConfigured: false,
    };
  });

export const adminSetSuspended = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1), suspended: z.boolean(), reason: z.string().max(300).optional().default("") }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;
    const profile = await getProfileByUserId(sr, data.userId);
    if (!profile) return { ok: false, reason: "no_profile" };

    await sr.entities.UserProfile.update(profile.id, {
      suspended: data.suspended,
      suspended_reason: data.suspended ? data.reason : "",
      visible: data.suspended ? false : true,
    });

    await notify(sr, {
      userId: data.userId,
      type: "security",
      title: data.suspended ? "Your account has been suspended" : "Your account has been reinstated",
      body: data.suspended
        ? data.reason || "Contact support if you believe this was a mistake."
        : "Your profile is visible again and you can use HeartSync AI normally.",
      link: "/settings",
    });

    await logAction(sr, context, data.suspended ? "suspend_user" : "reinstate_user", data.userId, data.reason);
    return { ok: true };
  });

export const adminReviewReport = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      reportId: z.string().min(1),
      status: z.enum(["open", "reviewing", "resolved", "dismissed"]),
      note: z.string().max(500).optional().default(""),
      suspendUser: z.boolean().optional().default(false),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    const report = await sr.entities.Report.get(data.reportId).catch(() => null);
    if (!report) return { ok: false, reason: "not_found" };

    await sr.entities.Report.update(report.id, {
      status: data.status,
      admin_note: data.note,
      action_taken: data.suspendUser ? "account suspended" : data.status,
    });

    if (data.suspendUser) {
      const profile = await getProfileByUserId(sr, report.reported_user_id);
      if (profile) {
        await sr.entities.UserProfile.update(profile.id, {
          suspended: true,
          suspended_reason: `Report reviewed: ${report.reason}`,
          visible: false,
        });
        await notify(sr, {
          userId: report.reported_user_id,
          type: "security",
          title: "Your account has been suspended",
          body: `A report was upheld (${report.reason}). Contact support if you believe this is a mistake.`,
          link: "/settings",
        });
      }
    }

    await logAction(
      sr,
      context,
      "review_report",
      report.reported_user_id,
      `${data.status}${data.suspendUser ? " + suspended" : ""} — ${report.reason}`,
    );
    return { ok: true };
  });

export const adminUpdatePlan = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      planId: z.string().min(1),
      patch: z.object({
        name: z.string().min(2).max(60).optional(),
        tagline: z.string().max(160).optional(),
        price_monthly: z.number().min(0).max(100000).optional(),
        price_quarterly: z.number().min(0).max(100000).optional(),
        price_yearly: z.number().min(0).max(100000).optional(),
        daily_likes: z.number().min(0).max(1000).optional(),
        daily_super_likes: z.number().min(0).max(1000).optional(),
        features: z.array(z.string().max(140)).max(20).optional(),
        recommended: z.boolean().optional(),
        active: z.boolean().optional(),
      }),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;
    const updated = await sr.entities.PremiumPlan.update(data.planId, data.patch);
    await logAction(sr, context, "update_plan", "", `${updated.name}: ${Object.keys(data.patch).join(", ")}`);
    return { ok: true, plan: updated };
  });

export const adminGrantSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      userId: z.string().min(1),
      planCode: z.enum(["premium", "premium_plus"]),
      cycle: z.enum(["monthly", "quarterly", "yearly"]),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    const plan = asArray(await sr.entities.PremiumPlan.filter({ code: data.planCode }, { limit: 1 }))[0];
    if (!plan) return { ok: false, reason: "unknown_plan" };

    const existing = asArray(
      await sr.entities.Subscription.filter({ user_id: data.userId, status: "active" }, { limit: 5 }),
    );
    for (const sub of existing) {
      await sr.entities.Subscription.update(sub.id, { status: "canceled", cancel_at_period_end: true });
    }

    const start = new Date();
    const end = new Date(start);
    end.setMonth(end.getMonth() + cycleMonths[data.cycle]);

    const subscription = await sr.entities.Subscription.create({
      user_id: data.userId,
      plan_code: data.planCode,
      billing_cycle: data.cycle,
      status: "active",
      amount_inr: 0,
      started_at: start.toISOString(),
      current_period_end: end.toISOString(),
      cancel_at_period_end: false,
      provider: "complimentary",
      granted_by_admin: true,
    });

    await sr.entities.PaymentTransaction.create({
      user_id: data.userId,
      subscription_id: subscription.id,
      plan_code: data.planCode,
      billing_cycle: data.cycle,
      amount_inr: 0,
      currency: "INR",
      status: "paid",
      provider: "complimentary",
      description: "Complimentary membership granted by an administrator",
    });

    await notify(sr, {
      userId: data.userId,
      type: "subscription",
      title: `${plan.name} activated`,
      body: `Your ${plan.name} membership is active until ${end.toLocaleDateString("en-IN")}.`,
      link: "/subscription",
    });

    await logAction(sr, context, "grant_subscription", data.userId, `${data.planCode} / ${data.cycle}`);
    return { ok: true };
  });

export const adminCancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    const subs = asArray(
      await sr.entities.Subscription.filter({ user_id: data.userId, status: "active" }, { limit: 10 }),
    );
    if (!subs.length) return { ok: false, reason: "none" };

    for (const sub of subs) {
      await sr.entities.Subscription.update(sub.id, {
        status: "canceled",
        cancel_at_period_end: true,
        canceled_at: new Date().toISOString(),
        current_period_end: new Date().toISOString(),
      });
    }

    await notify(sr, {
      userId: data.userId,
      type: "subscription",
      title: "Your membership was ended by an administrator",
      body: "You can subscribe again at any time.",
      link: "/premium",
    });

    await logAction(sr, context, "cancel_subscription", data.userId, "");
    return { ok: true };
  });

export const adminDeleteMatch = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ matchId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    const match = await sr.entities.Match.get(data.matchId).catch(() => null);
    if (!match) return { ok: false, reason: "not_found" };

    await sr.entities.Match.delete(match.id);

    for (const memberId of [match.user_a_id, match.user_b_id]) {
      await notify(sr, {
        userId: memberId,
        type: "system",
        title: "A match was removed",
        body: "An administrator removed this match from the platform.",
        link: "/matches",
      });
    }

    await logAction(sr, context, "delete_match", match.user_a_id, `removed match ${match.user_a_id} ↔ ${match.user_b_id}`);
    return { ok: true };
  });

export const adminMakeAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    if (data.userId === context.user.id) return { ok: false, reason: "self" };

    const target = await sr.entities.User.get(data.userId).catch(() => null);
    if (!target) return { ok: false, reason: "not_found" };
    if (target.role === "admin") return { ok: false, reason: "already_admin" };

    await sr.entities.User.update(target.id, { role: "admin" });

    await notify(sr, {
      userId: target.id,
      type: "system",
      title: "You are now an administrator",
      body: "You can open the Admin area to manage members, connections, reports and plans.",
      link: "/admin",
    });

    await logAction(sr, context, "promote_admin", target.id, target.email ?? "");
    return { ok: true };
  });

export const adminRemoveAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    if (data.userId === context.user.id) return { ok: false, reason: "self" };

    const target = await sr.entities.User.get(data.userId).catch(() => null);
    if (!target) return { ok: false, reason: "not_found" };
    if (target.role !== "admin") return { ok: false, reason: "not_admin" };

    await sr.entities.User.update(target.id, { role: "user" });

    await notify(sr, {
      userId: target.id,
      type: "system",
      title: "Your admin access was removed",
      body: "Another administrator removed your admin rights. You can keep using HeartSync AI as a member.",
      link: "/dashboard",
    });

    await logAction(sr, context, "remove_admin", target.id, target.email ?? "");
    return { ok: true };
  });

export const adminDeleteLike = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ likeId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const sr = context.getBase44().asServiceRole;

    const like = await sr.entities.Like.get(data.likeId).catch(() => null);
    if (!like) return { ok: false, reason: "not_found" };

    await sr.entities.Like.delete(like.id);
    await logAction(sr, context, "delete_like", like.from_user_id, `removed ${like.type} sent to ${like.to_user_id}`);
    return { ok: true };
  });