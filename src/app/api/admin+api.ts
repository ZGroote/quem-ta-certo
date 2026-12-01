import { rest, SERVICE_KEY, SUPABASE_URL } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/auth";
import { HttpError, oneOf, route, SUMMARY_COLS, toSummary } from "@/lib/server/cases";
import type { AdminData } from "@/lib/types";

async function count(path: string): Promise<number> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: "HEAD",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, Prefer: "count=exact" },
  });
  return Number(res.headers.get("content-range")?.split("/")[1] ?? 0);
}

// GET /api/admin -> AdminData (stats + open reports, newest first)
export const GET = route(async (request: Request) => {
  await requireAdmin(request);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [total, today, pub, hidden, users, reports] = await Promise.all([
    count("cases?select=id"),
    count(`cases?select=id&created_at=gte.${since}`),
    count("cases?select=id&is_public=is.true&hidden=is.false"),
    count("cases?select=id&hidden=is.true"),
    count("profiles?select=id"),
    rest(`reports?status=eq.aberta&select=id,reason,created_at,case:cases(${SUMMARY_COLS},hidden,report_count)&order=created_at.desc&limit=100`),
  ]);
  const data: AdminData = {
    stats: { total, today, public: pub, hidden, users },
    reports: reports.map((r: any) => ({
      id: r.id,
      reason: r.reason,
      createdAt: r.created_at,
      case: { ...toSummary(r.case), hidden: r.case.hidden, reportCount: r.case.report_count },
    })),
  };
  return Response.json(data);
});

// POST /api/admin { action, caseId?, reportId? } -> { ok }
//   ocultar / mostrar: hide or restore a case (also closes its open reports)
//   ignorar: dismiss one report
//   banir: suspend the case author's account and hide the case
//   apagar: delete the case for good
const ACTIONS = ["ocultar", "mostrar", "ignorar", "banir", "apagar"] as const;
export const POST = route(async (request: Request) => {
  await requireAdmin(request);
  const b = await request.json().catch(() => ({}));
  const action = oneOf(b.action, ACTIONS, "Ação");
  const caseId = typeof b.caseId === "string" ? encodeURIComponent(b.caseId) : null;
  const closeReports = (status: string) =>
    rest(`reports?case_id=eq.${caseId}&status=eq.aberta`, { method: "PATCH", body: JSON.stringify({ status }) });

  if (action === "ignorar") {
    if (!Number.isInteger(b.reportId)) throw new HttpError(400, "reportId inválido");
    await rest(`reports?id=eq.${b.reportId}`, { method: "PATCH", body: JSON.stringify({ status: "ignorada" }) });
    return Response.json({ ok: true });
  }
  if (!caseId) throw new HttpError(400, "caseId inválido");

  if (action === "ocultar" || action === "mostrar") {
    await rest(`cases?id=eq.${caseId}`, { method: "PATCH", body: JSON.stringify({ hidden: action === "ocultar" }) });
    await closeReports(action === "ocultar" ? "resolvida" : "ignorada");
  } else if (action === "banir") {
    const [c] = await rest(`cases?id=eq.${caseId}&select=owner_id`);
    if (!c?.owner_id) throw new HttpError(400, "Esse caso foi criado sem login; dá pra ocultar, mas não banir.");
    await rest(`profiles?id=eq.${c.owner_id}`, { method: "PATCH", body: JSON.stringify({ banned: true }) });
    await rest(`cases?id=eq.${caseId}`, { method: "PATCH", body: JSON.stringify({ hidden: true }) });
    await closeReports("resolvida");
  } else {
    await rest(`cases?id=eq.${caseId}`, { method: "DELETE" });
  }
  return Response.json({ ok: true });
});
