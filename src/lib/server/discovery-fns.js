import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  asArray,
  blockedUserIds,
  getProfileByUserId,
  isBlockedBetween,
  notify,
  pairKey,
  publicProfile,
  resolveMembership,
  startOfTodayIso,
} from "@/lib/server/core";

function wantsGender(interestedIn, gender) {
  if (interestedIn === "everyone") return true;
  if (interestedIn === "women") return gender === "woman";
  if (interestedIn === "men") return gender === "man";
  return true;
}

function withinReach(me, them, km) {
  if (!km || km >= 3000) return true;
  if (km >= 500) return Boolean(me.state && them.state && me.state === them.state);
  return Boolean(me.city && them.city && me.city.trim().toLowerCase() === them.city.trim().toLowerCase());
}

async function dailyUsage(sr, userId) {
  const todays = asArray(
    await sr.entities.Like.filter(
      { from_user_id: userId, created_date: { $gte: startOfTodayIso() } },
      { limit: 500 },
    ),
  );
  return {
    likes: todays.filter((l) => l.type !== "pass").length,
    superlikes: todays.filter((l) => l.type === "superlike").length,
  };
}

export const getDiscoverFeed = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      filters: z
        .object({
          ageMin: z.number().min(18).max(80).optional(),
          ageMax: z.number().min(18).max(80).optional(),
          distanceKm: z.number().min(1).max(5000).optional(),
          interests: z.array(z.string().max(40)).max(12).optional(),
          goal: z.string().max(40).optional(),
          city: z.string().max(60).optional(),
        })
        .optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;
    const me = await getProfileByUserId(sr, userId);
    const membership = await resolveMembership(sr, userId);
    const usage = await dailyUsage(sr, userId);

    if (!me) {
      return { needsProfile: true, profiles: [], membership: membership.limits, remaining: { likes: 0, superlikes: 0 } };
    }

    const blocked = await blockedUserIds(sr, userId);
    const acted = new Set(
      asArray(await sr.entities.Like.filter({ from_user_id: userId }, { limit: 800 })).map((l) => l.to_user_id),
    );

    const candidates = asArray(
      await sr.entities.UserProfile.filter({ onboarding_complete: true }, { limit: 200, sort: "-last_active" }),
    );

    const f = data.filters ?? {};
    const ageMin = f.ageMin ?? me.pref_age_min ?? 18;
    const ageMax = f.ageMax ?? me.pref_age_max ?? 45;
    const reach = f.distanceKm ?? me.pref_distance_km ?? 3000;
    const wantedInterests = (f.interests ?? []).map((i) => i.toLowerCase());

    const profiles = candidates
      .filter((p) => {
        if (p.user_id === userId) return false;
        if (acted.has(p.user_id)) return false;
        if (blocked.has(p.user_id)) return false;
        if (p.visible === false || p.suspended) return false;
        if (!wantsGender(me.interested_in, p.gender)) return false;
        if (!wantsGender(p.interested_in, me.gender)) return false;
        const age = publicProfile(p).age;
        if (age === null || age < ageMin || age > ageMax) return false;
        if (!withinReach(me, p, reach)) return false;
        if (f.goal && p.relationship_goal !== f.goal) return false;
        if (f.city && !(p.city ?? "").toLowerCase().includes(f.city.toLowerCase())) return false;
        if (wantedInterests.length) {
          const theirs = (p.interests ?? []).map((i) => i.toLowerCase());
          if (!wantedInterests.some((i) => theirs.includes(i))) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aBoost = a.boost_until && new Date(a.boost_until) > new Date() ? 1 : 0;
        const bBoost = b.boost_until && new Date(b.boost_until) > new Date() ? 1 : 0;
        if (aBoost !== bBoost) return bBoost - aBoost;
        return new Date(b.last_active ?? 0) - new Date(a.last_active ?? 0);
      })
      .slice(0, 12)
      .map(publicProfile);

    return {
      needsProfile: false,
      profiles,
      membership: membership.limits,
      remaining: {
        likes: membership.limits.unlimitedLikes ? null : Math.max(0, membership.limits.dailyLikes - usage.likes),
        superlikes: Math.max(0, membership.limits.dailySuper - usage.superlikes),
      },
    };
  });

export const likeUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toUserId: z.string().min(1), type: z.enum(["like", "superlike", "pass"]) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;
    const { toUserId, type } = data;

    if (toUserId === userId) return { ok: false, reason: "self" };
    if (await isBlockedBetween(sr, userId, toUserId)) return { ok: false, reason: "blocked" };

    const existing = asArray(
      await sr.entities.Like.filter({ from_user_id: userId, to_user_id: toUserId }, { limit: 1 }),
    );
    if (existing.length) return { ok: false, reason: "already_acted" };

    const membership = await resolveMembership(sr, userId);
    const usage = await dailyUsage(sr, userId);

    if (type === "superlike" && usage.superlikes >= membership.limits.dailySuper) {
      return { ok: false, reason: "superlike_limit", tier: membership.tier };
    }
    if (type !== "pass" && !membership.limits.unlimitedLikes && usage.likes >= membership.limits.dailyLikes) {
      return { ok: false, reason: "like_limit", tier: membership.tier };
    }

    await sr.entities.Like.create({ from_user_id: userId, to_user_id: toUserId, type });

    const myProfile = await getProfileByUserId(sr, userId);

    if (type !== "pass") {
      await notify(sr, {
        userId: toUserId,
        type: type === "superlike" ? "superlike" : "like",
        title: type === "superlike" ? "Someone sent you a Super Like" : "Someone liked your profile",
        body: "Open Likes to see who it was.",
        link: "/likes",
      });
    }

    const reciprocal =
      type === "pass"
        ? []
        : asArray(
            await sr.entities.Like.filter(
              { from_user_id: toUserId, to_user_id: userId, type: { $in: ["like", "superlike"] } },
              { limit: 1 },
            ),
          );

    if (reciprocal.length) {
      const key = pairKey(userId, toUserId);
      const existingMatch = asArray(await sr.entities.Match.filter({ pair_key: key }, { limit: 1 }));
      if (!existingMatch.length) {
        const [a, b] = [userId, toUserId].sort();
        const match = await sr.entities.Match.create({
          user_a_id: a,
          user_b_id: b,
          pair_key: key,
          origin: "match",
          last_message_at: null,
        });
        const otherProfile = await getProfileByUserId(sr, toUserId);
        await notify(sr, {
          userId: toUserId,
          type: "match",
          title: `You matched with ${myProfile?.full_name ?? "someone new"}`,
          body: "Say hello while the moment is fresh.",
          link: `/messages/${match.id}`,
        });
        await notify(sr, {
          userId,
          type: "match",
          title: `You matched with ${otherProfile?.full_name ?? "someone new"}`,
          body: "Say hello while the moment is fresh.",
          link: `/messages/${match.id}`,
        });
        return {
          ok: true,
          matched: true,
          matchId: match.id,
          matchedWith: publicProfile(otherProfile),
          remaining: {
            likes: membership.limits.unlimitedLikes ? null : Math.max(0, membership.limits.dailyLikes - usage.likes - 1),
            superlikes: Math.max(0, membership.limits.dailySuper - usage.superlikes - (type === "superlike" ? 1 : 0)),
          },
        };
      }
      // A chat thread that turns into a mutual like becomes a real match.
      if ((existingMatch[0].origin ?? "match") === "message_request") {
        await sr.entities.Match.update(existingMatch[0].id, { origin: "match" });
      }
      return { ok: true, matched: true, matchId: existingMatch[0].id };
    }

    return {
      ok: true,
      matched: false,
      remaining: {
        likes: membership.limits.unlimitedLikes ? null : Math.max(0, membership.limits.dailyLikes - usage.likes - 1),
        superlikes: Math.max(0, membership.limits.dailySuper - usage.superlikes - (type === "superlike" ? 1 : 0)),
      },
    };
  });

export const undoPass = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ toUserId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const membership = await resolveMembership(sr, context.user.id);
    if (!membership.limits.canUndoPass) return { ok: false, reason: "premium_only" };

    const passes = asArray(
      await sr.entities.Like.filter(
        { from_user_id: context.user.id, to_user_id: data.toUserId, type: "pass" },
        { limit: 1 },
      ),
    );
    if (!passes.length) return { ok: false, reason: "no_pass" };
    await sr.entities.Like.delete(passes[0].id);
    return { ok: true };
  });

// A member who doesn't like a profile can pass it to the admin team for review.
export const passProfileToAdmin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      toUserId: z.string().min(1),
      reason: z.enum(["not my type", "fake profile", "inappropriate photos", "harassment", "underage", "other"]),
      note: z.string().max(400).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    if (data.toUserId === userId) return { ok: false, reason: "self" };
    if (await isBlockedBetween(sr, userId, data.toUserId)) return { ok: false, reason: "blocked" };

    const todays = asArray(
      await sr.entities.Report.filter(
        { reporter_id: userId, source: "pass", created_date: { $gte: startOfTodayIso() } },
        { limit: 20 },
      ),
    );
    if (todays.length >= 10) return { ok: false, reason: "rate_limited" };

    const existing = asArray(
      await sr.entities.Like.filter({ from_user_id: userId, to_user_id: data.toUserId }, { limit: 1 }),
    );
    if (!existing.length) {
      await sr.entities.Like.create({ from_user_id: userId, to_user_id: data.toUserId, type: "pass" });
    }

    const flagged = await getProfileByUserId(sr, data.toUserId);
    await sr.entities.Report.create({
      reporter_id: userId,
      reported_user_id: data.toUserId,
      reported_name: flagged?.full_name ?? "",
      reason: data.reason,
      details: data.note,
      source: "pass",
      status: "open",
    });

    return { ok: true };
  });

export const getWhoLikedMe = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;
    const membership = await resolveMembership(sr, userId);
    const blocked = await blockedUserIds(sr, userId);

    const likes = asArray(
      await sr.entities.Like.filter(
        { to_user_id: userId, type: { $in: ["like", "superlike"] } },
        { limit: 300, sort: "-created_date" },
      ),
    ).filter((l) => !blocked.has(l.from_user_id));

    const seen = new Set();
    const unique = likes.filter((l) => {
      if (seen.has(l.from_user_id)) return false;
      seen.add(l.from_user_id);
      return true;
    });

    if (!membership.limits.canSeeWhoLiked) {
      return { locked: true, count: unique.length, tier: membership.tier, items: [] };
    }

    const profiles = asArray(
      await sr.entities.UserProfile.filter(
        { user_id: { $in: unique.map((l) => l.from_user_id) } },
        { limit: 300 },
      ),
    );
    const byUser = new Map(profiles.map((p) => [p.user_id, p]));

    const items = unique
      .map((like) => {
        const profile = byUser.get(like.from_user_id);
        if (!profile) return null;
        return {
          likeId: like.id,
          type: like.type,
          likedAt: like.created_date,
          profile: publicProfile(profile),
        };
      })
      .filter(Boolean);

    return { locked: false, count: items.length, tier: membership.tier, items };
  });

// The member who received a like can remove it when they are not interested.
export const dismissLike = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ likeId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const incoming = await sr.entities.Like.get(data.likeId).catch(() => null);
    if (!incoming || incoming.to_user_id !== userId) return { ok: false, reason: "not_found" };

    await sr.entities.Like.delete(incoming.id);

    // Passing on them keeps them out of Discover too.
    const existing = asArray(
      await sr.entities.Like.filter({ from_user_id: userId, to_user_id: incoming.from_user_id }, { limit: 1 }),
    );
    if (!existing.length) {
      await sr.entities.Like.create({ from_user_id: userId, to_user_id: incoming.from_user_id, type: "pass" });
    }

    return { ok: true };
  });