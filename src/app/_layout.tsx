import { useEffect } from "react";
import { Platform, Pressable, Text } from "react-native";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import { BowlbyOne_400Regular } from "@expo-google-fonts/bowlby-one";
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono";
import { StatusBar } from "expo-status-bar";
import { colors, fonts } from "@/lib/theme";

// Tabs are the main screens; everything else opens on top with a back button.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ SpaceGrotesk_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold, BowlbyOne_400Regular, IBMPlexMono_500Medium });
  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);
  // phones keep the splash until the font is ready; web renders right away and swaps the font in
  if (!fontsLoaded && Platform.OS !== "web") return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.extrabold },
          headerShadowVisible: false,
          headerBackTitle: "Voltar",
          // Opened straight from a link (invite, shared verdict): no history to go back to, so offer home.
          headerLeft: ({ canGoBack }) =>
            canGoBack ? undefined : (
              <Pressable accessibilityRole="link" onPress={() => router.replace("/")} hitSlop={12} style={{ marginRight: 12 }}>
                <Text style={{ color: colors.accent, fontFamily: fonts.extrabold, fontSize: 16 }}>Início</Text>
              </Pressable>
            ),
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="novo" options={{ title: "Abrir caso" }} />
        <Stack.Screen name="caso/[id]" options={{ title: "Julgamento" }} />
        <Stack.Screen name="entrar" options={{ title: "Entrar" }} />
        <Stack.Screen name="admin" options={{ title: "Painel admin" }} />
        <Stack.Screen name="loja" options={{ title: "Loja" }} />
        <Stack.Screen name="termos" options={{ title: "Termos de uso" }} />
        <Stack.Screen name="privacidade" options={{ title: "Privacidade" }} />
      </Stack>
    </>
  );
}
