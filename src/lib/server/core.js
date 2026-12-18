// Shared helpers used by the dating features' server functions.
// Pure JavaScript: nothing here touches server-only APIs, so it is safe to bundle.
export const FREE_LIMITS = { daily_likes: 10, daily_super_likes: 1 };

// list()/filter() return an array, or a page when options were passed.
export const asArray = (res) => (Array.isArray(res) ? res : (res?.items ?? []));

export function calcAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age -= 1;
  return age;
}

export function pairKey(a, b) {
  return [a, b].sort().join("__");
}

export function limitsFromPlan(plan, tier) {
  const fallbackLikes = tier === "free" ? FREE_LIMITS.daily_likes : 0;
  const fallbackSuper = tier === "free" ? FREE_LIMITS.daily_super_likes : tier === "premium" ? 5 : 10;
  const dailyLikes = plan?.daily_likes ?? fallbackLikes;
  const dailySuper = plan?.daily_super_likes ?? fallbackSuper;
  return {
    dailyLikes,
    dailySuper,
    unlimitedLikes: !dailyLikes,
    canSeeWhoLiked: tier !== "free",
    canUndoPass: tier !== "free",
    canBoost: tier !== "free",
    advancedFilters: tier !== "free",
    tier,
  };
}

export async function resolveMembership(sr, userId) {
  const subs = asArray(
    await sr.entities.Subscription.filter({ user_id: userId, status: "active" }, { sort: "-created_date", limit: 5 }),
  );
  const now = Date.now();
  for (const sub of subs) {
    const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : null;
    if (end && end > now) {
      const plan = asArray(await sr.entities.PremiumPlan.filter({ code: sub.plan_code }, { limit: 1 }))[0];
      return { tier: sub.plan_code, subscription: sub, plan, limits: limitsFromPlan(plan, sub.plan_code) };
    }
    await sr.entities.Subscription.update(sub.id, { status: "expired" });
  }
  const freePlan = asArray(await sr.entities.PremiumPlan.filter({ code: "free" }, { limit: 1 }))[0];
  return { tier: "free", subscription: null, plan: freePlan, limits: limitsFromPlan(freePlan, "free") };
}

export async function notify(sr, { userId, type, title, body = "", link = "" }) {
  if (!userId) return null;
  return sr.entities.Notification.create({ user_id: userId, type, title, body, link, is_read: false });
}

export async function getProfileByUserId(sr, userId) {
  const rows = asArray(await sr.entities.UserProfile.filter({ user_id: userId }, { limit: 1 }));
  return rows[0] ?? null;
}

export async function blockedUserIds(sr, userId) {
  const mine = asArray(await sr.entities.Block.filter({ blocker_id: userId }, { limit: 500 }));
  const theirs = asArray(await sr.entities.Block.filter({ blocked_id: userId }, { limit: 500 }));
  return new Set([...mine.map((b) => b.blocked_id), ...theirs.map((b) => b.blocker_id)]);
}

export async function isBlockedBetween(sr, a, b) {
  const forward = asArray(await sr.entities.Block.filter({ blocker_id: a, blocked_id: b }, { limit: 1 }));
  if (forward.length) return true;
  const backward = asArray(await sr.entities.Block.filter({ blocker_id: b, blocked_id: a }, { limit: 1 }));
  return backward.length > 0;
}

export function startOfTodayIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

// A member-facing view of a profile: preferences and internal flags stay private.
export function publicProfile(profile) {
  if (!profile) return null;
  const {
    id, user_id, full_name, date_of_birth, gender, city, state, bio, interests, education,
    profession, relationship_goal, languages, lifestyle, photos, last_active, boost_until,
  } = profile;
  return {
    id, user_id, full_name, date_of_birth, gender, city, state, bio, interests, education,
    profession, relationship_goal, languages, lifestyle, photos, last_active, boost_until,
    age: calcAge(date_of_birth),
  };
}