import { Pressable, Text } from "react-native";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "@/lib/theme";

// Tabs are the main screens; everything else opens on top with a back button.
export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
          headerBackTitle: "Voltar",
          // Opened straight from a link (invite, shared verdict): no history to go back to, so offer home.
          headerLeft: ({ canGoBack }) =>
            canGoBack ? undefined : (
              <Pressable accessibilityRole="link" onPress={() => router.replace("/")} hitSlop={12} style={{ marginRight: 12 }}>
                <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 16 }}>⚖️ Início</Text>
              </Pressable>
            ),
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="novo" options={{ title: "Abrir caso" }} />
        <Stack.Screen name="caso/[id]" options={{ title: "Julgamento" }} />
        <Stack.Screen name="entrar" options={{ title: "Entrar" }} />
        <Stack.Screen name="admin" options={{ title: "Painel admin" }} />
        <Stack.Screen name="termos" options={{ title: "Termos de uso" }} />
        <Stack.Screen name="privacidade" options={{ title: "Privacidade" }} />
      </Stack>
    </>
  );
}
