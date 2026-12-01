// Server-only. Caps AI verdicts per client IP so nobody can burn the Anthropic budget by spamming cases.
import { count, rest, SERVICE_KEY } from "./db";
import { HttpError } from "./cases";

const PER_HOUR = 20; // ponytail: flat per-IP cap; shared IPs (offices, mobile carriers) may hit it, raise or key by user if so

function clientIp(request: Request) {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "local"
  );
}

async function hash(ip: string) {
  // peppered so the stored hash can't be reversed by brute-forcing the IPv4 space
  const data = new TextEncoder().encode(`${SERVICE_KEY.slice(-16)}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function takeJudgeSlot(request: Request) {
  const ip_hash = await hash(clientIp(request));
  const since = new Date(Date.now() - 3600_000).toISOString();
  if ((await count(`judge_log?select=id&ip_hash=eq.${ip_hash}&created_at=gte.${since}`)) >= PER_HOUR) {
    throw new HttpError(429, "O juiz precisa de um café ☕ Muitos julgamentos seguidos, tente daqui a pouco.");
  }
  await rest("judge_log", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ip_hash }) });
}
