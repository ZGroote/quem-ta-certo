import { insertCase } from "@/lib/server/db";
import { judgeCase, juryTech } from "@/lib/server/judge";
import { requireUser } from "@/lib/server/auth";
import { takeJudgeSlot } from "@/lib/server/ratelimit";
import { canUseJudge, grant, isPlus, spend } from "@/lib/server/billing";
import { categories, HttpError, judgeIds, LIMITS, modeIds, newToken, oneOf, route, text, toPublic } from "@/lib/server/cases";
import { asCharacter, COSTS } from "@/lib/types";

// POST /api/cases -> { case, ownerToken, inviteToken? }   (login required; answering an invite is not)
// body: { title, category, judge, mode, nameA, nameB, storyA, storyB?, charA?, charB?, tier?: "padrao"|"premium", juryTech?: boolean }
// "rapido": creator tells both sides, judged right away. "duelo": returns an invite token for the other side.
// Credits for premium / júri técnico are charged here (duelo: charged now, used when the other side answers)
// and refunded if the AI call fails.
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
  // only sent when picked (duelo: the other side picks theirs when answering)
  const charA = asCharacter(b.charA);
  const charB = mode === "rapido" ? asCharacter(b.charB) : null;
  Object.assign(base, charA && { char_a: charA }, charB && { char_b: charB });
  const tier = b.tier === "premium" ? ("premium" as const) : ("padrao" as const);
  const wantsJury = b.juryTech === true;
  if (!(await canUseJudge(user.id, user.profile, base.judge))) {
    throw new HttpError(402, "Esse juiz é exclusivo. Desbloqueie com créditos ou assine o Quem Tá Certo+.");
  }
  const story_b = mode === "rapido" ? text(b.storyB, "A versão da outra pessoa", LIMITS.story, { multiline: true }) : null;
  await takeJudgeSlot(request); // hourly cap per IP (also stops flooding with duels)

  const id = crypto.randomUUID();
  const cost = (tier === "premium" ? COSTS.premium : 0) + (wantsJury && !isPlus(user.profile) ? COSTS.juryTech : 0);
  if (cost) await spend(user.id, cost, "caso", id);

  const ids = {
    id,
    invite_token: newToken(),
    owner_token: newToken(),
    jury_token: newToken(),
    owner_id: user.id,
    answerer_id: null,
    tier,
    jury_tech_requested: wantsJury,
  };

  try {
    if (mode === "rapido") {
      const input = { ...base, story_b };
      const [verdict, jury] = await Promise.all([judgeCase(input, tier), wantsJury ? juryTech(input) : null]);
      const row = await insertCase({ ...ids, ...base, story_b, status: "julgado", verdict, ...(jury && { jury_tech: jury }) });
      return Response.json({ case: toPublic(row), ownerToken: row.owner_token });
    }
    const row = await insertCase({ ...ids, ...base, story_b: null, status: "aguardando", verdict: null });
    return Response.json({ case: toPublic(row), ownerToken: row.owner_token, inviteToken: row.invite_token });
  } catch (e) {
    if (cost) await grant(user.id, cost, "estorno", id).catch(() => {});
    throw e;
  }
});
