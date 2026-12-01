import { count, rest } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { route } from "@/lib/server/cases";
import type { AppNotification } from "@/lib/types";

// GET /api/notifications -> { unread, items }   (latest 30)
export const GET = route(async (request: Request) => {
  const user = await requireUser(request);
  const [unread, rows] = await Promise.all([
    count(`notifications?select=id&user_id=eq.${user.id}&read=is.false`),
    rest<any[]>(`notifications?user_id=eq.${user.id}&select=id,case_id,kind,title,read,created_at&order=created_at.desc&limit=30`),
  ]);
  const items: AppNotification[] = rows.map((r) => ({
    id: r.id,
    caseId: r.case_id,
    kind: r.kind,
    title: r.title,
    read: r.read,
    createdAt: r.created_at,
  }));
  return Response.json({ unread, items });
});

// POST /api/notifications { ids?: number[], caseId?: string, all?: true } -> { ok }   mark as read
export const POST = route(async (request: Request) => {
  const user = await requireUser(request);
  const b = await request.json().catch(() => ({}));
  let filter = `user_id=eq.${user.id}&read=is.false`;
  if (Array.isArray(b.ids) && b.ids.every(Number.isInteger)) filter += `&id=in.(${b.ids.join(",")})`;
  else if (typeof b.caseId === "string") filter += `&case_id=eq.${encodeURIComponent(b.caseId)}`;
  else if (b.all !== true) return Response.json({ ok: true });
  await rest(`notifications?${filter}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ read: true }) });
  return Response.json({ ok: true });
});
