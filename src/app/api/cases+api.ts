import { insertCase } from "@/lib/server/db";
import { judgeCase } from "@/lib/server/judge";
import { requireUser } from "@/lib/server/auth";
import { takeJudgeSlot } from "@/lib/server/ratelimit";
import { categories, judgeIds, LIMITS, modeIds, newToken, oneOf, route, text, toPublic } from "@/lib/server/cases";

// POST /api/cases -> { case, ownerToken, inviteToken? }   (login required; answering an invite is not)
// "rapido": creator tells both sides, judged right away. "duelo": returns an invite token for the other side.
// ownerToken proves "I am side A" without login (kept in device history).
export const POST = route(async (request: Request) => {
  const b = await request.json().catch(() => ({}));
  const user = await requireUser(request); // opening a case needs an account (401 otherwise; banned = 403)
  const mode = oneOf(b.mode, modeIds, "Modo");
  const base = {
    title: text(b.title, "Título do caso", LIMITS.title),
    category: oneOf(b.category, categories, "Categoria"),
    judge: oneOf(b.judge, judgeIds, "Juiz"),
    mode,
    name_a: text(b.nameA, "Seu nome", LIMITS.name),
    name_b: text(b.nameB, "Nome da outra pessoa", LIMITS.name),
    story_a: text(b.storyA, "Sua versão", LIMITS.story, { multiline: true }),
  };
  const ids = {
    id: crypto.randomUUID(),
    invite_token: newToken(),
    owner_token: newToken(),
    owner_id: user.id,
    answerer_id: null,
  };

  if (mode === "rapido") {
    const story_b = text(b.storyB, "A versão da outra pessoa", LIMITS.story, { multiline: true });
    await takeJudgeSlot(request);
    const verdict = await judgeCase({ ...base, story_b });
    const row = await insertCase({ ...ids, ...base, story_b, status: "julgado", verdict });
    return Response.json({ case: toPublic(row), ownerToken: row.owner_token });
  }

  await takeJudgeSlot(request); // same hourly cap, so nobody floods the database with duels
  const row = await insertCase({ ...ids, ...base, story_b: null, status: "aguardando", verdict: null });
  return Response.json({ case: toPublic(row), ownerToken: row.owner_token, inviteToken: row.invite_token });
});
