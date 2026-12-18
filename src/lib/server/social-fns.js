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

async function loadMatches(sr, userId) {
  const [asA, asB] = await Promise.all([
    sr.entities.Match.filter({ user_a_id: userId }, { limit: 200 }),
    sr.entities.Match.filter({ user_b_id: userId }, { limit: 200 }),
  ]);
  const matches = [...asArray(asA), ...asArray(asB)];
  if (!matches.length) return [];

  const otherIds = [...new Set(matches.map((m) => (m.user_a_id === userId ? m.user_b_id : m.user_a_id)))];
  const [profilesRes, messagesRes] = await Promise.all([
    sr.entities.UserProfile.filter({ user_id: { $in: otherIds } }, { limit: 300 }),
    sr.entities.Message.filter(
      { match_id: { $in: matches.map((m) => m.id) } },
      { limit: 800, sort: "-created_date" },
    ),
  ]);

  const profileByUser = new Map(asArray(profilesRes).map((p) => [p.user_id, p]));
  const lastByMatch = new Map();
  const unreadByMatch = new Map();
  for (const msg of asArray(messagesRes)) {
    if (!lastByMatch.has(msg.match_id)) lastByMatch.set(msg.match_id, msg);
    if (msg.recipient_id === userId && !msg.is_read) {
      unreadByMatch.set(msg.match_id, (unreadByMatch.get(msg.match_id) ?? 0) + 1);
    }
  }

  return matches
    .map((m) => {
      const otherId = m.user_a_id === userId ? m.user_b_id : m.user_a_id;
      const last = lastByMatch.get(m.id) ?? null;
      return {
        id: m.id,
        createdAt: m.created_date,
        origin: m.origin ?? "match",
        messageStatus: m.message_status ?? "none",
        requestedBy: m.requested_by ?? null,
        unread: unreadByMatch.get(m.id) ?? 0,
        lastMessage: last
          ? {
              content: last.content,
              image_url: last.image_url,
              sender_id: last.sender_id,
              created_date: last.created_date,
            }
          : null,
        profile: publicProfile(profileByUser.get(otherId)),
      };
    })
    .sort(
      (a, b) =>
        new Date(b.lastMessage?.created_date ?? b.createdAt) - new Date(a.lastMessage?.created_date ?? a.createdAt),
    );
}

export const getMatches = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const matches = await loadMatches(sr, context.user.id);
    return { matches: matches.filter((m) => m.profile) };
  });

export const getDashboard = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const [profile, membership, matches, likesReceived, unread] = await Promise.all([
      getProfileByUserId(sr, userId),
      resolveMembership(sr, userId),
      loadMatches(sr, userId),
      sr.entities.Like.count({ to_user_id: userId, type: { $in: ["like", "superlike"] } }),
      sr.entities.Message.count({ recipient_id: userId, is_read: false }),
    ]);

    const usage = asArray(
      await sr.entities.Like.filter(
        { from_user_id: userId, created_date: { $gte: startOfTodayIso() } },
        { limit: 300 },
      ),
    );

    return {
      profile: profile ? { ...profile, age: publicProfile(profile).age } : null,
      membership: { tier: membership.tier, limits: membership.limits, subscription: membership.subscription },
      stats: {
        likesReceived,
        matches: matches.length,
        unread,
        likesUsedToday: usage.filter((l) => l.type !== "pass").length,
      },
      // A match whose partner deleted their profile has nothing to show.
      recentMatches: matches.filter((m) => m.profile).slice(0, 4),
      conversations: matches.filter((m) => m.profile && m.lastMessage).slice(0, 4),
    };
  });

export const getConversation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ matchId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const match = await sr.entities.Match.get(data.matchId).catch(() => null);
    if (!match) return { ok: false, reason: "not_found" };
    if (match.user_a_id !== userId && match.user_b_id !== userId) return { ok: false, reason: "forbidden" };

    const otherId = match.user_a_id === userId ? match.user_b_id : match.user_a_id;
    const [other, messages, blocked] = await Promise.all([
      getProfileByUserId(sr, otherId),
      sr.entities.Message.filter({ match_id: match.id }, { limit: 300, sort: "created_date" }),
      isBlockedBetween(sr, userId, otherId),
    ]);

    const messageList = asArray(messages);
    const messageStatus = match.message_status ?? "none";

    return {
      ok: true,
      match: { id: match.id, created_date: match.created_date },
      other: publicProfile(other),
      blocked,
      messageStatus,
      requestedBy: match.requested_by ?? null,
      requestedByMe: match.requested_by === userId,
      // Matches that already exchanged messages stay open.
      canMessage: messageStatus === "accepted" || messageList.length > 0,
      messages: messageList.map((m) => ({
        id: m.id,
        sender_id: m.sender_id,
        recipient_id: m.recipient_id,
        content: m.content,
        image_url: m.image_url,
        is_read: Boolean(m.is_read),
        created_date: m.created_date,
      })),
    };
  });

export const sendMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      matchId: z.string().min(1),
      content: z.string().max(2000).optional().default(""),
      imageUrl: z.string().max(600).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;
    const content = data.content.trim();

    if (!content && !data.imageUrl) return { ok: false, reason: "empty" };

    const match = await sr.entities.Match.get(data.matchId).catch(() => null);
    if (!match) return { ok: false, reason: "not_found" };
    if (match.user_a_id !== userId && match.user_b_id !== userId) return { ok: false, reason: "forbidden" };

    const otherId = match.user_a_id === userId ? match.user_b_id : match.user_a_id;
    if (await isBlockedBetween(sr, userId, otherId)) return { ok: false, reason: "blocked" };

    // Messaging opens only after the other member accepts a message request.
    if ((match.message_status ?? "none") !== "accepted") {
      const history = await sr.entities.Message.count({ match_id: match.id });
      if (!history) return { ok: false, reason: "request_required" };
    }

    const recent = asArray(
      await sr.entities.Message.filter(
        { sender_id: userId, created_date: { $gte: new Date(Date.now() - 60000).toISOString() } },
        { limit: 40 },
      ),
    );
    if (recent.length >= 25) return { ok: false, reason: "rate_limited" };

    const message = await sr.entities.Message.create({
      match_id: match.id,
      sender_id: userId,
      recipient_id: otherId,
      content,
      image_url: data.imageUrl,
      is_read: false,
    });

    await sr.entities.Match.update(match.id, {
      last_message_at: message.created_date,
      last_message_preview: content.slice(0, 90) || "Photo",
    });

    const sender = await getProfileByUserId(sr, userId);
    await notify(sr, {
      userId: otherId,
      type: "message",
      title: `New message from ${sender?.full_name ?? "your match"}`,
      body: content.slice(0, 110) || "Sent you a photo",
      link: `/messages/${match.id}`,
    });

    return { ok: true, message };
  });

export const markConversationRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ matchId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    await sr.entities.Message.updateMany(
      { match_id: data.matchId, recipient_id: context.user.id, is_read: false },
      { $set: { is_read: true, read_at: new Date().toISOString() } },
    );
    return { ok: true };
  });

async function loadMatchForMember(sr, matchId, userId) {
  const match = await sr.entities.Match.get(matchId).catch(() => null);
  if (!match) return { error: "not_found" };
  if (match.user_a_id !== userId && match.user_b_id !== userId) return { error: "forbidden" };
  return { match, otherId: match.user_a_id === userId ? match.user_b_id : match.user_a_id };
}

// Any member can ask another member to start a chat — no mutual match needed.
export const requestMessageToUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    if (data.userId === userId) return { ok: false, reason: "self" };
    if (await isBlockedBetween(sr, userId, data.userId)) return { ok: false, reason: "blocked" };

    const key = pairKey(userId, data.userId);
    const existing = asArray(await sr.entities.Match.filter({ pair_key: key }, { limit: 1 }));
    const match = existing[0] ?? null;

    let matchId = match?.id ?? null;
    let accepted = false;

    if (match) {
      const status = match.message_status ?? "none";
      if (status === "accepted") return { ok: true, status, matchId };
      if (status === "declined") return { ok: false, reason: "declined" };
      if (status === "requested" && match.requested_by === userId) return { ok: true, status, matchId };

      // Asking back when they already asked you accepts the request.
      accepted = status === "requested";
      await sr.entities.Match.update(match.id, {
        message_status: accepted ? "accepted" : "requested",
        requested_by: accepted ? match.requested_by : userId,
        requested_at: match.requested_at ?? new Date().toISOString(),
      });
    } else {
      const [a, b] = [userId, data.userId].sort();
      const created = await sr.entities.Match.create({
        user_a_id: a,
        user_b_id: b,
        pair_key: key,
        origin: "message_request",
        message_status: "requested",
        requested_by: userId,
        requested_at: new Date().toISOString(),
      });
      matchId = created.id;
    }

    const me = await getProfileByUserId(sr, userId);
    const myName = me?.full_name ?? "Someone";
    await notify(sr, {
      userId: data.userId,
      type: "message",
      title: accepted ? `${myName} accepted your message request` : `${myName} wants to message you`,
      body: accepted ? "You can message each other now." : "Open the request to accept or decline.",
      link: `/messages/${matchId}`,
    });

    return { ok: true, status: accepted ? "accepted" : "requested", matchId };
  });

export const respondToMessageRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ matchId: z.string().min(1), accept: z.boolean() }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const { match, otherId, error } = await loadMatchForMember(sr, data.matchId, userId);
    if (error) return { ok: false, reason: error };
    if ((match.message_status ?? "none") !== "requested" || match.requested_by === userId) {
      return { ok: false, reason: "no_request" };
    }

    await sr.entities.Match.update(match.id, { message_status: data.accept ? "accepted" : "declined" });

    const me = await getProfileByUserId(sr, userId);
    const myName = me?.full_name ?? "Your match";
    await notify(sr, {
      userId: otherId,
      type: "message",
      title: data.accept ? `${myName} accepted your message request` : `${myName} declined your message request`,
      body: data.accept ? "You can message each other now." : "They chose not to start a chat.",
      link: `/messages/${match.id}`,
    });

    return { ok: true, status: data.accept ? "accepted" : "declined" };
  });

export const getMemberProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const viewerId = context.user.id;
    const profile = await getProfileByUserId(sr, data.userId);
    if (!profile) return { ok: false, reason: "not_found" };

    const [blocked, myLike, theirLike, match] = await Promise.all([
      isBlockedBetween(sr, viewerId, data.userId),
      asArray(await sr.entities.Like.filter({ from_user_id: viewerId, to_user_id: data.userId }, { limit: 1 })),
      asArray(await sr.entities.Like.filter({ from_user_id: data.userId, to_user_id: viewerId }, { limit: 1 })),
      asArray(
        await sr.entities.Match.filter(
          { pair_key: [viewerId, data.userId].sort().join("__") },
          { limit: 1 },
        ),
      ),
    ]);

    const isAdmin = context.user.role === "admin";
    const isSelf = viewerId === data.userId;
    const matchId = match[0]?.id ?? null;
    // Only the member, an admin, or someone they matched with sees the detailed profile.
    const canSeeDetails = isSelf || isAdmin || Boolean(matchId);
    const full = publicProfile(profile);

    const visibleProfile = canSeeDetails
      ? full
      : {
          id: full.id,
          user_id: full.user_id,
          full_name: full.full_name,
          date_of_birth: full.date_of_birth,
          age: full.age,
          gender: full.gender,
          city: full.city,
          state: full.state,
          photos: full.photos,
        };

    return {
      ok: true,
      profile: visibleProfile,
      locked: !canSeeDetails,
      isAdmin,
      canSeeDetails,
      isSelf,
      blocked,
      myAction: myLike[0]?.type ?? null,
      likedMe: theirLike.some((l) => l.type !== "pass"),
      matchId,
      messageStatus: match[0]?.message_status ?? "none",
      requestedByMe: match[0]?.requested_by === viewerId,
    };
  });

export const blockUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    if (data.userId === context.user.id) return { ok: false, reason: "self" };
    const existing = asArray(
      await sr.entities.Block.filter({ blocker_id: context.user.id, blocked_id: data.userId }, { limit: 1 }),
    );
    if (!existing.length) {
      await sr.entities.Block.create({ blocker_id: context.user.id, blocked_id: data.userId });
    }
    return { ok: true };
  });

export const unblockUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    await sr.entities.Block.deleteMany({ blocker_id: context.user.id, blocked_id: data.userId });
    return { ok: true };
  });

export const listBlocked = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const sr = context.getBase44().asServiceRole;
    const blocks = asArray(await sr.entities.Block.filter({ blocker_id: context.user.id }, { limit: 200 }));
    if (!blocks.length) return { items: [] };
    const profiles = asArray(
      await sr.entities.UserProfile.filter(
        { user_id: { $in: blocks.map((b) => b.blocked_id) } },
        { limit: 200 },
      ),
    );
    return { items: profiles.map(publicProfile) };
  });

export const reportUser = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      userId: z.string().min(1),
      reason: z.enum(["fake profile", "inappropriate photos", "harassment", "spam", "underage", "other"]),
      details: z.string().max(600).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;
    if (data.userId === userId) return { ok: false, reason: "self" };

    const todays = asArray(
      await sr.entities.Report.filter(
        { reporter_id: userId, created_date: { $gte: startOfTodayIso() } },
        { limit: 20 },
      ),
    );
    if (todays.length >= 10) return { ok: false, reason: "rate_limited" };

    const reported = await getProfileByUserId(sr, data.userId);
    await sr.entities.Report.create({
      reporter_id: userId,
      reported_user_id: data.userId,
      reported_name: reported?.full_name ?? "",
      reason: data.reason,
      details: data.details,
      status: "open",
    });

    return { ok: true };
  });