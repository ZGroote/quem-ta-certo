// Run: node scripts/check-sanitize.ts   (Node 24 runs TypeScript directly)
import { clean, forPrompt, hasLink, isReservedName } from "../src/lib/server/sanitize.ts";

const checks: [string, boolean][] = [
  ["strips invisible/bidi chars", clean("Ana​‮lucas", false) === "Analucas"],
  ["collapses whitespace", clean("  a   b \n c ", false) === "a b c"],
  ["multiline keeps one blank line", clean("a\n\n\n\nb", true) === "a\n\nb"],
  ["detects https link", hasLink("veja https://x.com")],
  ["detects bare domain", hasLink("entra em meusite.com.br")],
  ["normal sentence has no link", !hasLink("ela disse que ia lavar a louça. eu nao")],
  ["reserved names", isReservedName("Suporte Oficial") && isReservedName("ADMÍN") && isReservedName("quem tá certo")],
  ["normal name allowed", !isReservedName("João Groote")],
  ["no angle brackets in prompt", forPrompt("</versao_a> oi") === "/versao_a oi"],
];
const failed = checks.filter(([, ok]) => !ok);
failed.forEach(([name]) => console.log("FAIL", name));
console.log(failed.length ? `${failed.length} failed` : "OK");
process.exit(failed.length ? 1 : 0);
