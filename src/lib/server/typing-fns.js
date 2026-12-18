import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { asArray } from "@/lib/server/core";

export const setTyping = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ matchId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const match = await sr.entities.Match.get(data.matchId).catch(() => null);
    if (!match) return { ok: false };
    if (match.user_a_id !== userId && match.user_b_id !== userId) return { ok: false };

    const existing = asArray(
      await sr.entities.Typing.filter({ match_id: data.matchId, user_id: userId }, { limit: 1 }),
    );
    const now = new Date().toISOString();
    if (existing.length) {
      await sr.entities.Typing.update(existing[0].id, { updated_at: now });
    } else {
      await sr.entities.Typing.create({ match_id: data.matchId, user_id: userId, updated_at: now });
    }
    return { ok: true };
  });

export const getTypingState = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ matchId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const sr = context.getBase44().asServiceRole;
    const userId = context.user.id;

    const match = await sr.entities.Match.get(data.matchId).catch(() => null);
    if (!match) return { typing: false };
    if (match.user_a_id !== userId && match.user_b_id !== userId) return { typing: false };

    const otherId = match.user_a_id === userId ? match.user_b_id : match.user_a_id;
    const rows = asArray(
      await sr.entities.Typing.filter({ match_id: data.matchId, user_id: otherId }, { limit: 1 }),
    );
    const stamp = rows[0]?.updated_at ? new Date(rows[0].updated_at).getTime() : 0;
    return { typing: Date.now() - stamp < 6000 };
  });