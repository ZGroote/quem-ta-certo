import { getCase, rest } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { HttpError, route, text } from "@/lib/server/cases";

// POST /api/cases/:id/report { reason } -> { ok }   (3 reports auto-hide the case until an admin reviews)
export const POST = route(async (request: Request, { id }: Record<string, string>) => {
  const user = await requireUser(request);
  const b = await request.json().catch(() => ({}));
  const reason = text(b.reason, "Motivo", 300);
  const row = await getCase(id);
  if (!row) throw new HttpError(404, "Caso não encontrado");

  await rest("reports?on_conflict=case_id,reporter_id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ case_id: id, reporter_id: user.id, reason }),
  });
  return Response.json({ ok: true });
});
