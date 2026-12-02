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
  const { error } = await supabase().auth.signInWithOtp({
    email: email.trim(),
    options: { shouldCreateUser: true, emailRedirectTo },
  });
  if (error)
    throw new Error(
      error.message.includes("rate") ? "Muitas tentativas. Espere um pouco." : "Não deu pra enviar o e-mail.",
    );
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
// "recovery" = came from the "Esqueci minha senha" e-mail: logged in, now must pick a new password.
export async function sessionFromUrl(url: string | null): Promise<"ok" | "recovery" | "none"> {
  const hash = url?.split("#")[1];
  if (!hash) return "none";
  const p = new URLSearchParams(hash);
  if (p.get("error_description")) throw new Error("Esse link expirou ou já foi usado. Peça outro.");
  const access_token = p.get("access_token");
  const refresh_token = p.get("refresh_token");
  if (!access_token || !refresh_token) return "none";
  const { error } = await supabase().auth.setSession({ access_token, refresh_token });
  if (error) throw new Error("Esse link expirou ou já foi usado. Peça outro.");
  return p.get("type") === "recovery" ? "recovery" : "ok";
}

// The 6-digit code needs our own e-mail template, which Supabase only allows with custom SMTP.
// Turn on with EXPO_PUBLIC_EMAIL_CODE=true once SMTP + the template in docs are set up.
export const codeLoginEnabled = process.env.EXPO_PUBLIC_EMAIL_CODE === "true";

export async function verifyLink(tokenHash: string) {
  const { error } = await supabase().auth.verifyOtp({ token_hash: tokenHash, type: "email" });
  if (error) throw new Error("Esse link expirou ou já foi usado. Peça outro.");
}

export const signOut = () => supabase().auth.signOut();

// E-mail + password: works without sending any e-mail (Supabase's free sender only mails project members),
// as long as "Confirm email" is off in Supabase > Authentication > Sign In / Providers > Email.
const authError = (msg: string) => {
  if (/already registered|already been registered/i.test(msg)) return 'Esse e-mail já tem conta. Use "Já tenho conta".';
  if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/password/i.test(msg) && /(6|8|characters|weak)/i.test(msg))
    return "Senha fraca: use pelo menos 8 caracteres, com letras e números.";
  if (/different from the old/i.test(msg)) return "Use uma senha diferente da antiga.";
  if (/email not confirmed/i.test(msg)) return "Confirme seu e-mail antes de entrar.";
  if (/rate|too many/i.test(msg)) return "Muitas tentativas. Espere um pouco.";
  return "Não deu pra entrar agora. Tente de novo.";
};

export async function signUpWithPassword(email: string, password: string) {
  const { data, error } = await supabase().auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(authError(error.message));
  // with "Confirm email" on, there is no session yet: the user must confirm by e-mail first
  return { needsConfirmation: !data.session };
}

export async function signInWithPassword(email: string, password: string) {
  const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(authError(error.message));
}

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

// Same redirect URL as the login link (already allowed in Supabase); /entrar sees type=recovery in the #fragment.
export async function sendPasswordReset(email: string) {
  const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: Linking.createURL("/entrar", { queryParams: { metodo: "link" } }),
  });
  if (error) throw new Error(authError(error.message));
}

export async function setNewPassword(password: string) {
  const { error } = await supabase().auth.updateUser({ password });
  if (error) throw new Error(authError(error.message));
}
