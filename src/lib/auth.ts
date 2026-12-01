// Client-side optional login: Supabase Auth with a 6-digit code by e-mail (same flow on web, iOS, Android;
// no deep links needed). Only the session lives here; all data goes through our API routes.
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

// Without the public keys the app still works; login is just unavailable.
export const authEnabled = !!process.env.EXPO_PUBLIC_SUPABASE_URL && !!process.env.EXPO_PUBLIC_SUPABASE_KEY;

// Lazy so server-side rendering of web pages never touches storage.
export function supabase(): SupabaseClient {
  if (!authEnabled) throw new Error("Login indisponível no momento.");
  client ??= createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_KEY!, {
    auth: {
      storage: Platform.OS === "web" ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

const isServer = Platform.OS === "web" && typeof window === "undefined";

export async function accessToken(): Promise<string | null> {
  if (isServer || !authEnabled) return null;
  const { data } = await supabase().auth.getSession();
  return data.session?.access_token ?? null;
}

// The user picks "código" or "link"; the e-mail template reads .RedirectTo to send only that one:
//   RedirectTo == CODE_MARKER  -> e-mail shows the 6-digit {{ .Token }}
//   otherwise                  -> e-mail button goes to {{ .RedirectTo }}&token_hash=...&type=email (our /entrar)
// Both URLs must be in Supabase Auth > URL Configuration > Redirect URLs.
export const CODE_MARKER = "quemtacerto://codigo";

async function sendOtp(email: string, emailRedirectTo: string) {
  const { error } = await supabase().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo } });
  if (error) throw new Error(error.message.includes("rate") ? "Muitas tentativas. Espere um pouco." : "Não deu pra enviar o e-mail.");
}

export const sendCode = (email: string) => sendOtp(email, CODE_MARKER);

// Link back into this same app: http(s)://site/entrar on web, quemtacerto://entrar (or exp:// in Expo Go) on phones.
export const sendLink = (email: string, volta?: string) =>
  sendOtp(email, Linking.createURL("/entrar", { queryParams: { metodo: "link", ...(volta && { volta }) } }));

export async function verifyCode(email: string, code: string) {
  const { error } = await supabase().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
  if (error) throw new Error("Código inválido ou expirado.");
}

// Supabase's default e-mail (no custom SMTP) links to its own /verify, which then redirects back to
// emailRedirectTo with the session in the URL fragment: #access_token=...&refresh_token=...
export async function sessionFromUrl(url: string | null): Promise<"ok" | "none"> {
  const hash = url?.split("#")[1];
  if (!hash) return "none";
  const p = new URLSearchParams(hash);
  if (p.get("error_description")) throw new Error("Esse link expirou ou já foi usado. Peça outro.");
  const access_token = p.get("access_token");
  const refresh_token = p.get("refresh_token");
  if (!access_token || !refresh_token) return "none";
  const { error } = await supabase().auth.setSession({ access_token, refresh_token });
  if (error) throw new Error("Esse link expirou ou já foi usado. Peça outro.");
  return "ok";
}

// The 6-digit code needs our own e-mail template, which Supabase only allows with custom SMTP.
// Turn on with EXPO_PUBLIC_EMAIL_CODE=true once SMTP + the template in docs are set up.
export const codeLoginEnabled = process.env.EXPO_PUBLIC_EMAIL_CODE === "true";

export async function verifyLink(tokenHash: string) {
  const { error } = await supabase().auth.verifyOtp({ token_hash: tokenHash, type: "email" });
  if (error) throw new Error("Esse link expirou ou já foi usado. Peça outro.");
}

export const signOut = () => supabase().auth.signOut();

// Current session (null = anonymous). `ready` is false until the stored session has been read.
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!authEnabled) return setReady(true);
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return { session, ready };
}
