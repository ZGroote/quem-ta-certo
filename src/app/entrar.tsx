import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Button, Chip, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import * as Linking from "expo-linking";
import { codeLoginEnabled, sendCode, sendLink, sessionFromUrl, verifyCode, verifyLink } from "@/lib/auth";

type Metodo = "codigo" | "link";

export default function Entrar() {
  const { volta, token_hash } = useLocalSearchParams<{ volta?: string; token_hash?: string }>();
  const [metodo, setMetodo] = useState<Metodo>(codeLoginEnabled ? "codigo" : "link");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // only internal paths: an external URL in ?volta= would be an open redirect
  const goBack = () =>
    router.replace((volta && volta.startsWith("/") && !volta.startsWith("//") ? volta : "/") as Href);

  // Arrived from the e-mail link: log in right away. Our own template sends ?token_hash=; Supabase's
  // default e-mail comes back with the session in the #fragment instead.
  const url = Linking.useURL();
  const [fromLink, setFromLink] = useState(!!token_hash);
  useEffect(() => {
    const href = typeof window !== "undefined" && window.location ? window.location.href : url;
    const attempt = token_hash ? verifyLink(token_hash).then(() => "ok" as const) : sessionFromUrl(href);
    attempt.then(
      (r) => {
        if (r === "ok") goBack();
      },
      (e) => {
        setFromLink(true);
        setError(e.message);
        setLoading(false);
      },
    );
    if (token_hash || href?.includes("access_token=")) {
      setFromLink(true);
      setLoading(true);
    }
  }, [token_hash, url]);

  async function send() {
    setLoading(true);
    setError("");
    try {
      await (metodo === "codigo" ? sendCode(email) : sendLink(email, volta));
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra enviar o e-mail.");
    } finally {
      setLoading(false);
    }
  }

  async function enter() {
    setLoading(true);
    setError("");
    try {
      await verifyCode(email, code);
      goBack();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Código inválido ou expirado.");
      setLoading(false);
    }
  }

  if (fromLink) {
    return (
      <Screen center>
        <Title>{loading ? "🔑 Entrando..." : "Ops"}</Title>
        <ErrorText>{error}</ErrorText>
        {!loading && (
          <Button
            label="Pedir outro"
            onPress={() => {
              setFromLink(false);
              setError("");
              router.replace("/entrar" as Href);
            }}
          />
        )}
      </Screen>
    );
  }

  const reset = () => {
    setSent(false);
    setCode("");
    setError("");
  };

  return (
    <Screen>
      <Title>Entrar</Title>
      <Muted>
        Entre pra abrir casos, votar no Tribunal do Povo e ter seu histórico em qualquer aparelho. Quem recebe um
        convite responde sem conta.
      </Muted>

      {!sent ? (
        <>
          <Field
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          {codeLoginEnabled ? (
            <>
              <Muted>Como você quer entrar?</Muted>
              <View style={{ flexDirection: "row", gap: 8, justifyContent: "center" }}>
                <Chip label="🔢 Código no e-mail" selected={metodo === "codigo"} onPress={() => setMetodo("codigo")} />
                <Chip label="🔗 Link no e-mail" selected={metodo === "link"} onPress={() => setMetodo("link")} />
              </View>
            </>
          ) : null}
          <Muted>
            {metodo === "codigo"
              ? "Você recebe 6 números e digita aqui. Funciona mesmo abrindo o e-mail em outro aparelho."
              : codeLoginEnabled
                ? "Você recebe um botão. Abra o e-mail neste aparelho e toque nele pra entrar."
                : 'Você recebe um e-mail (em inglês, "Your sign-in link"). Abra neste aparelho e toque em "Sign in".'}
          </Muted>
          <Button
            label={metodo === "codigo" ? "Enviar código" : "Enviar link"}
            loading={loading}
            onPress={() => void send()}
          />
        </>
      ) : metodo === "codigo" ? (
        <>
          <Muted>Enviamos um código para {email}. Confira também o spam.</Muted>
          <Field
            label="Código de 6 dígitos"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
          />
          <Button label="Entrar" loading={loading} onPress={() => void enter()} />
          <Button label="Reenviar código" variant="ghost" onPress={() => void send()} />
          <Button label="Trocar e-mail ou jeito de entrar" variant="ghost" onPress={reset} />
        </>
      ) : (
        <>
          <Title>📩 Confira seu e-mail</Title>
          <Muted>
            Enviamos um link para {email}. Abra neste aparelho e toque no link do e-mail. Confira também o spam.
          </Muted>
          <Button label="Reenviar link" variant="ghost" loading={loading} onPress={() => void send()} />
          <Button label="Trocar e-mail ou jeito de entrar" variant="ghost" onPress={reset} />
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
