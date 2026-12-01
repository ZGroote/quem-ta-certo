// Server-only. Every piece of user text passes through here before it is stored or shown to the AI.

// zero-width chars, bidi overrides (used to disguise text) and BOM
const INVISIBLE = /[​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;
// control chars except \n and \t
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
const LINK = /(https?:\/\/|www\.|\b[\w-]+\.(com|net|org|br|io|app|xyz|me|info|link|ly|gg|tv|site|online|shop|bet)\b)/i;

export function clean(s: string, multiline: boolean): string {
  let t = s.normalize("NFKC").replace(INVISIBLE, "").replace(CONTROL, "");
  t = multiline ? t.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n") : t.replace(/\s+/g, " ");
  return t.trim();
}

export const hasLink = (s: string) => LINK.test(s);

// Display names that could pass for staff or the brand.
const RESERVED = /(admin|moderador|modera|suporte|oficial|staff|equipe|quem ?ta ?certo|drtechnology)/;
export const isReservedName = (s: string) =>
  RESERVED.test(s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase());

// Angle brackets are removed only from what goes into the prompt, so nobody can fake a closing </versao_a> tag.
export const forPrompt = (s: string) => s.replace(/[<>]/g, "");
