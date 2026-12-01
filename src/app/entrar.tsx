import { useState } from "react";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Button, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { sendCode, verifyCode } from "@/lib/auth";

export default function Entrar() {
  const { volta } = useLocalSearchParams<{ volta?: string }>();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    setLoading(true);
    setError("");
    try {
      await sendCode(email);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra enviar o código.");
    } finally {
      setLoading(false);
    }
  }
  async function enter() {
    setLoading(true);
    setError("");
    try {
      await verifyCode(email, code);
      // only internal paths: an external URL in ?volta= would be an open redirect
      const safe = volta && volta.startsWith("/") && !volta.startsWith("//") ? volta : "/perfil";
      router.replace(safe as Href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Código inválido ou expirado.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <Screen>
      <Title>Entrar</Title>
      <Muted>Login é opcional: serve pra votar, publicar e ter seu histórico em qualquer aparelho.</Muted>
      <Field
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Button
        label={loading && !sent ? "Enviando..." : "Enviar código"}
        loading={loading && !sent}
        onPress={() => void send()}
      />
      {sent && (
        <>
          <Field
            label="Código de 6 dígitos"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
          />
          <Button label={loading ? "Entrando..." : "Entrar"} loading={loading} onPress={() => void enter()} />
          <Button label="Reenviar código" variant="ghost" onPress={() => void send()} />
          <Button
            label="Trocar e-mail"
            variant="ghost"
            onPress={() => {
              setSent(false);
              setCode("");
            }}
          />
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
