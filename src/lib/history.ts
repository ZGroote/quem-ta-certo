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
