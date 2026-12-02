import { completeCase, getCase, rest } from "@/lib/server/db";
import { judgeCase, juryTech } from "@/lib/server/judge";
import { currentUser } from "@/lib/server/auth";
import { takeJudgeSlot } from "@/lib/server/ratelimit";
import { notify } from "@/lib/server/notify";
import { HttpError, LIMITS, roleOf, route, text, toPublic, visiblyPublic } from "@/lib/server/cases";
import { asCharacter, type CaseView } from "@/lib/types";

async function load(id: string) {
  const row = await getCase(id);
  if (!row) throw new HttpError(404, "Caso não encontrado");
  return row;
}

// GET /api/cases/:id?t=<invite>&dono=<owner>&juri=<jury> -> CaseView
export const GET = route(async (request: Request, { id }: Record<string, string>) => {
  const row = await load(id);
  const sp = new URL(request.url).searchParams;
  const t = sp.get("t");
  const user = await currentUser(request);
  const role = roleOf(row, { t, dono: sp.get("dono"), userId: user?.id });
  // Hidden by moderation: only the two sides still see it.
  if (row.hidden && !role) throw new HttpError(404, "Caso não encontrado");
  const judged = row.status === "julgado";

  const view: CaseView = {
    case: toPublic(row),
    role,
    canAnswer: row.status === "aguardando" && t === row.invite_token,
    canJury: judged && !!row.jury_token && sp.get("juri") === row.jury_token,
    ...(role === "a" && row.status === "aguardando" && { inviteToken: row.invite_token }),
    ...(role && judged && row.jury_token && { juryToken: row.jury_token }),
  };
  if (user && visiblyPublic(row)) {
    const [v] = await rest(`votes?case_id=eq.${id}&user_id=eq.${user.id}&select=side,funny`);
    if (v) view.myVote = v;
  }
  return Response.json(view);
});

// POST /api/cases/:id { token, storyB, charB? } -> { case }  (the invited side answers without an account, then the judge rules)
export const POST = route(async (request: Request, { id }: Record<string, string>) => {
  const b = await request.json().catch(() => ({}));
  const row = await load(id);
  if (row.status !== "aguardando") return Response.json({ case: toPublic(row) });
  if (b.token !== row.invite_token) throw new HttpError(403, "Link de convite inválido");

  const user = await currentUser(request);
  const story_b = text(b.storyB, "Sua versão", LIMITS.story, { multiline: true });
  await takeJudgeSlot(request);
  const input = { ...row, story_b };
  // tier and júri técnico were paid for by the creator when the case was opened
  const [verdict, jury] = await Promise.all([
    judgeCase(input, row.tier ?? "padrao"),
    row.jury_tech_requested ? juryTech(input) : null,
  ]);
  const saved = await completeCase(id, {
    story_b,
    ...(asCharacter(b.charB) && { char_b: asCharacter(b.charB) }),
    verdict,
    status: "julgado",
    answerer_id: user && !user.profile.banned ? user.id : null,
    ...(jury && { jury_tech: jury }),
  });
  if (saved?.owner_id) {
    await notify(saved.owner_id, id, "veredito", `${row.name_b} respondeu e o veredito de "${row.title}" saiu!`);
  }
  return Response.json({ case: toPublic(saved ?? (await load(id))) });
});
