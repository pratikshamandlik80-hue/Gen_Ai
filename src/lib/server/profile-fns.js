import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  asArray,
  calcAge,
  getProfileByUserId,
  resolveMembership,
} from "@/lib/server/core";

const profileInput = z.object({
  full_name: z.string().min(2).max(80),
  date_of_birth: z.string().min(8).max(10),
  gender: z.enum(["woman", "man", "non-binary", "other"]),
  interested_in: z.enum(["women", "men", "everyone"]),
  city: z.string().min(1).max(60),
  state: z.string().max(60).optional().default(""),
  bio: z.string().max(800).optional().default(""),
  interests: z.array(z.string().max(40)).max(12).optional().default([]),
  education: z.string().max(120).optional().default(""),
  profession: z.string().max(120).optional().default(""),
  relationship_goal: z.string().max(40).optional().default("something casual"),
  languages: z.array(z.string().max(30)).max(10).optional().default([]),
  lifestyle: z.record(z.string(), z.string()).optional().default({}),
  photos: z.array(z.string().max(600)).max(6).optional().default([]),
  pref_age_min: z.number().min(18).max(80).optional().default(18),
  pref_age_max: z.number().min(18).max(80).optional().default(35),
  pref_distance_km: z.number().min(1).max(5000).optional().default(3000),
  pref_interests: z.array(z.string().max(40)).max(12).optional().default([]),
  onboarding_complete: z.boolean().optional().default(false),
});

export const getMyProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;
    const profile = await getProfileByUserId(sr, userId);
    const membership = await resolveMembership(sr, userId);

    if (profile) {
      const stale = !profile.last_active || Date.now() - new Date(profile.last_active).getTime() > 120000;
      if (stale) await sr.entities.UserProfile.update(profile.id, { last_active: new Date().toISOString() });
    }

    return {
      user: { id: userId, email: context.user.email, full_name: context.user.full_name, role: context.user.role },
      profile: profile ? { ...profile, age: calcAge(profile.date_of_birth) } : null,
      membership: {
        tier: membership.tier,
        limits: membership.limits,
        subscription: membership.subscription,
        plan: membership.plan,
      },
    };
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileInput)
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const age = calcAge(data.date_of_birth);
    if (age === null) return { ok: false, reason: "invalid_dob" };
    if (age < 18) return { ok: false, reason: "underage" };
    if (data.pref_age_min > data.pref_age_max) return { ok: false, reason: "invalid_range" };

    const payload = {
      ...data,
      date_of_birth: data.date_of_birth.slice(0, 10),
      last_active: new Date().toISOString(),
    };

    const existing = await getProfileByUserId(sr, userId);
    let saved;
    if (existing) {
      saved = await sr.entities.UserProfile.update(existing.id, payload);
    } else {
      saved = await sr.entities.UserProfile.create({ ...payload, user_id: userId, visible: true });
    }

    return { ok: true, profile: { ...saved, age: calcAge(saved.date_of_birth) } };
  });

export const setProfileVisibility = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ visible: z.boolean() }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const profile = await getProfileByUserId(sr, context.user.id);
    if (!profile) return { ok: false };
    await sr.entities.UserProfile.update(profile.id, { visible: data.visible });
    return { ok: true, visible: data.visible };
  });

export const boostProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const membership = await resolveMembership(sr, context.user.id);
    if (!membership.limits.canBoost) return { ok: false, reason: "premium_only" };

    const profile = await getProfileByUserId(sr, context.user.id);
    if (!profile) return { ok: false, reason: "no_profile" };

    const until = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    await sr.entities.UserProfile.update(profile.id, { boost_until: until });
    return { ok: true, boostUntil: until };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const profile = await getProfileByUserId(sr, userId);
    if (profile) await sr.entities.UserProfile.delete(profile.id);

    await sr.entities.Like.deleteMany({ from_user_id: userId });
    await sr.entities.Like.deleteMany({ to_user_id: userId });
    await sr.entities.Block.deleteMany({ blocker_id: userId });
    await sr.entities.Notification.deleteMany({ user_id: userId });
    await sr.entities.Message.deleteMany({ sender_id: userId });
    await sr.entities.Message.deleteMany({ recipient_id: userId });
    await sr.entities.Match.deleteMany({ user_a_id: userId });
    await sr.entities.Match.deleteMany({ user_b_id: userId });
    await sr.entities.Subscription.deleteMany({ user_id: userId });

    const reports = asArray(await sr.entities.Report.filter({ reporter_id: userId }, { limit: 200 }));
    if (reports.length) await sr.entities.Report.deleteMany({ reporter_id: userId });

    return { ok: true };
  });