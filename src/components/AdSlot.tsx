// Espaço provisório: depois entra AdSense (web) / AdMob (app).
import { Text, View } from "react-native";
import { useBilling } from "@/lib/billing";
import { colors, fonts, radius } from "@/lib/theme";

export default function AdSlot({ placement: _placement }: { placement: "julgando" | "veredito" }) {
  const { info } = useBilling();
  if (process.env.EXPO_PUBLIC_ADS !== "test" || info?.plus) return null;
  return (
    <View
      accessibilityLabel="Publicidade"
      style={{
        height: 90,
        borderWidth: 2,
        borderStyle: "dashed",
        borderColor: colors.border,
        borderRadius: radius.lg,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.card,
      }}
    >
      <Text style={{ color: colors.muted, fontFamily: fonts.semibold, fontSize: 13 }}>Publicidade</Text>
      <Text style={{ color: colors.muted, fontFamily: fonts.regular, fontSize: 12 }}>
        Seu anúncio aqui · espaço de teste
      </Text>
    </View>
  );
}
