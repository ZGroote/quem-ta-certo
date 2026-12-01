import { rest } from "@/lib/server/db";
import { route, SUMMARY_COLS, toSummary } from "@/lib/server/cases";

// GET /api/public?sort=engracados|recentes&page=0 -> { cases: CaseSummary[] }
// "engracados" is the ranking of funniest cases (community 😂 votes).
const PAGE = 20;
export const GET = route(async (request: Request) => {
  const sp = new URL(request.url).searchParams;
  const order = sp.get("sort") === "recentes" ? "created_at.desc" : "funny_count.desc,created_at.desc";
  const page = Math.max(0, Number(sp.get("page")) || 0);
  const rows = await rest(
    `cases?is_public=is.true&hidden=is.false&select=${SUMMARY_COLS}&order=${order}&limit=${PAGE}&offset=${page * PAGE}`,
  );
  return Response.json({ cases: rows.map(toSummary) });
});
