// Device-local case history: works without login. Each entry keeps the token that proves which side you are,
// so reopening a case from here shows your role (consent toggle, invite link) on any screen.
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HistoryEntry } from "./types";

const KEY = "qtc:history";

export async function getHistory(): Promise<HistoryEntry[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]");
  } catch {
    return [];
  }
}

export async function addToHistory(entry: HistoryEntry) {
  const list = (await getHistory()).filter((e) => !(e.id === entry.id && e.role === entry.role));
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify([entry, ...list].slice(0, 200)));
  } catch {
    // storage full or blocked (private mode): history is a convenience, never block the flow
  }
}

// Link that reopens a case as the right side.
export const caseHref = (e: Pick<HistoryEntry, "id" | "role" | "token">) =>
  `/caso/${e.id}?${e.role === "a" ? "dono" : "t"}=${e.token}`;

// Random id kept on this device; lets friends vote once per device in the júri popular without an account.
export async function deviceKey(): Promise<string> {
  const K = "qtc:device";
  try {
    const saved = await AsyncStorage.getItem(K);
    if (saved) return saved;
    const fresh = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
    await AsyncStorage.setItem(K, fresh);
    return fresh;
  } catch {
    return `${Date.now()}${Math.random().toString(36).slice(2)}`.padEnd(24, "0"); // storage blocked: per-session key
  }
}
