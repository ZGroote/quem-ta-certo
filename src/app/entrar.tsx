import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Button, Chip, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { sendCode, sendLink, verifyCode, verifyLink } from "@/lib/auth";

type Metodo = "codigo" | "link";

export default function Entrar() {
  const { volta, token_hash } = useLocalSearchParams<{ volta?: string; token_hash?: string }>();
  const [metodo, setMetodo] = useState<Metodo>("codigo");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // only internal paths: an external URL in ?volta= would be an open redirect
  const goBack = () => router.replace((volta && volta.startsWith("/") && !volta.startsWith("//") ? volta : "/perfil") as Href);

  // Arrived from the e-mail link: log in right away.
  useEffect(() => {
    if (!token_hash) return;
    setLoading(true);
    verifyLink(token_hash).then(goBack, (e) => {
      setError(e.message);
      setLoading(false);
    });
  }, [token_hash]);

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

  if (token_hash) {
    return (
      <Screen center>
        <Title>{loading ? "🔑 Entrando..." : "Ops"}</Title>
        <ErrorText>{error}</ErrorText>
        {!loading && <Button label="Pedir outro" onPress={() => router.replace("/entrar" as Href)} />}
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
      <Muted>Login é opcional: serve pra votar, publicar e ter seu histórico em qualquer aparelho.</Muted>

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
          <Muted>Como você quer entrar?</Muted>
          <View style={{ flexDirection: "row", gap: 8, justifyContent: "center" }}>
            <Chip label="🔢 Código no e-mail" selected={metodo === "codigo"} onPress={() => setMetodo("codigo")} />
            <Chip label="🔗 Link no e-mail" selected={metodo === "link"} onPress={() => setMetodo("link")} />
          </View>
          <Muted>
            {metodo === "codigo"
              ? "Você recebe 6 números e digita aqui. Funciona mesmo abrindo o e-mail em outro aparelho."
              : "Você recebe um botão. Abra o e-mail neste aparelho e toque nele pra entrar."}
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
          <Field label="Código de 6 dígitos" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
          <Button label="Entrar" loading={loading} onPress={() => void enter()} />
          <Button label="Reenviar código" variant="ghost" onPress={() => void send()} />
          <Button label="Trocar e-mail ou jeito de entrar" variant="ghost" onPress={reset} />
        </>
      ) : (
        <>
          <Title>📩 Confira seu e-mail</Title>
          <Muted>Enviamos um link para {email}. Abra neste aparelho e toque em "Entrar". Confira também o spam.</Muted>
          <Button label="Reenviar link" variant="ghost" loading={loading} onPress={() => void send()} />
          <Button label="Trocar e-mail ou jeito de entrar" variant="ghost" onPress={reset} />
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
