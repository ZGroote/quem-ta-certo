import { rest } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { LIMITS, route, SUMMARY_COLS, text, toSummary } from "@/lib/server/cases";
import type { Profile } from "@/lib/types";

const toProfile = (u: Awaited<ReturnType<typeof requireUser>>): Profile => ({
  id: u.id,
  email: u.email,
  displayName: u.profile.display_name,
  isAdmin: u.profile.is_admin,
});

// GET /api/me -> { profile, cases }   (cases I opened or answered while logged in)
export const GET = route(async (request: Request) => {
  const user = await requireUser(request);
  const rows = await rest(
    `cases?or=(owner_id.eq.${user.id},answerer_id.eq.${user.id})&select=${SUMMARY_COLS}&order=created_at.desc&limit=100`,
  );
  return Response.json({ profile: toProfile(user), cases: rows.map(toSummary) });
});

// PATCH /api/me { displayName } -> { profile }
export const PATCH = route(async (request: Request) => {
  const user = await requireUser(request);
  const b = await request.json().catch(() => ({}));
  const display_name = text(b.displayName, "Nome", LIMITS.name);
  await rest(`profiles?id=eq.${user.id}`, { method: "PATCH", body: JSON.stringify({ display_name }) });
  return Response.json({ profile: { ...toProfile(user), displayName: display_name } });
});
