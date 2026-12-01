import { useState } from "react";
import { router, type Href } from "expo-router";
import { Button, Card, ErrorText, Heading, Muted, Screen, Title } from "@/components/ui";
import { Pill } from "@/components/motion";
import { checkout, testPay } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { useBilling } from "@/lib/billing";
import { brl, COSTS, PRODUCTS, type ProductId } from "@/lib/types";
import { colors, fonts } from "@/lib/theme";
import { Text, View } from "react-native";

export default function Loja() {
  const { session, ready } = useSession();
  const { info, setInfo, refresh } = useBilling();
  const [purchase, setPurchase] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  async function buy(product: ProductId) {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const result = await checkout(product);
      if (result.testMode) setPurchase(result.purchaseId);
      else setMessage("Pedido iniciado.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra iniciar a compra.");
    } finally {
      setLoading(false);
    }
  }
  async function pay() {
    if (!purchase) return;
    setLoading(true);
    setError("");
    try {
      setInfo(await testPay(purchase));
      setPurchase(null);
      setMessage("Pagamento de teste aprovado! Seus créditos já chegaram.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não deu pra confirmar o pagamento.");
    } finally {
      setLoading(false);
    }
  }
  if (!ready)
    return (
      <Screen center>
        <Muted>Carregando...</Muted>
      </Screen>
    );
  if (!session)
    return (
      <Screen>
        <Title>Loja</Title>
        <Muted>Entre pra comprar créditos e turbinar seus julgamentos.</Muted>
        <Button label="Entrar" onPress={() => router.push("/entrar?volta=%2Floja" as Href)} />
      </Screen>
    );
  return (
    <Screen>
      <Title>Loja</Title>
      <Text style={{ textAlign: "center", color: colors.accent, fontFamily: fonts.black, fontSize: 28 }}>
        {info?.credits ?? 0} créditos
      </Text>
      {info?.plus && (
        <Card>
          <Pill
            label={`Plus ativo${info.planUntil ? ` · até ${new Date(info.planUntil).toLocaleDateString("pt-BR")}` : ""}`}
            tone="success"
          />
        </Card>
      )}
      <Card>
        <Heading>Quem Tá Certo+</Heading>
        <Muted>{brl(PRODUCTS.find((p) => p.id === "plus_mensal")!.priceCents)}/mês</Muted>
        <Muted>✨ Todos os juízes</Muted>
        <Muted>⚖️ Júri técnico grátis</Muted>
        <Muted>🚫 Sem anúncios</Muted>
        <Muted>🎁 {PRODUCTS.find((p) => p.id === "plus_mensal")!.credits} créditos por mês</Muted>
        <Button label="Assinar Plus" loading={loading} onPress={() => void buy("plus_mensal")} />
      </Card>
      <Heading>Pacotes de créditos</Heading>
      {PRODUCTS.filter((p) => p.kind === "credits").map((p) => (
        <Card key={p.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Heading>{p.label}</Heading>
            {"badge" in p && <Pill label={p.badge} />}
          </View>
          <Muted>{brl(p.priceCents)}</Muted>
          <Button label="Comprar" loading={loading} onPress={() => void buy(p.id)} />
        </Card>
      ))}
      <Card>
        <Heading>O que dá pra fazer</Heading>
        <Muted>Julgamento premium · {COSTS.premium} créditos</Muted>
        <Muted>Júri técnico · {info?.plus ? "grátis no Plus" : `${COSTS.juryTech} créditos`}</Muted>
        <Muted>Desbloquear juiz · {info?.plus ? "incluído no Plus" : `${COSTS.unlockJudge} créditos`}</Muted>
      </Card>
      {purchase && (
        <Card>
          <Heading>Pagamento de teste</Heading>
          <Muted>Nenhuma cobrança real. Quando o pagamento for conectado, aqui entra o Pix/cartão.</Muted>
          <Button label="Simular pagamento aprovado" loading={loading} onPress={() => void pay()} />
          <Button label="Cancelar" variant="ghost" onPress={() => setPurchase(null)} />
        </Card>
      )}
      {message && <Muted>{message}</Muted>}
      <ErrorText>{error}</ErrorText>
      <Button
        label="Atualizar saldo"
        variant="ghost"
        onPress={() => void refresh().catch((e) => setError(e.message))}
      />
    </Screen>
  );
}
