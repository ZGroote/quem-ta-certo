// Bottom navigation (iOS, Android and web). The middle "+" isn't a screen: it opens /novo on top.
import { Platform, Text, View } from "react-native";
import { router } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { useNotifications } from "@/lib/notifications";
import { colors, fonts } from "@/lib/theme";

const icon = (emoji: string) => ({ focused }: { focused: boolean }) => (
  // decorative: the tab label is what screen readers announce
  <Text accessible={false} aria-hidden style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>
    {emoji}
  </Text>
);

export default function TabsLayout() {
  const { unread } = useNotifications();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        // native adds the home-indicator inset itself; web needs explicit room for icon + label
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 2.5,
          ...(Platform.OS === "web" && { height: 68, paddingTop: 6, paddingBottom: 10 }),
        },
        tabBarLabelStyle: { fontFamily: fonts.semibold },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: icon("⚖️") }} />
      <Tabs.Screen name="publicos" options={{ title: "Tribunal", tabBarIcon: icon("🏛️") }} />
      <Tabs.Screen
        name="abrir"
        options={{
          title: "Abrir caso",
          tabBarAccessibilityLabel: "Abrir um caso novo",
          tabBarIcon: () => (
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                marginTop: -14,
                backgroundColor: colors.accentStrong,
                alignItems: "center",
                justifyContent: "center",
                boxShadow: `3px 3px 0 ${colors.sideA}`,
              }}
            >
              <Text style={{ color: colors.onAccent, fontSize: 26, lineHeight: 28, fontFamily: fonts.bold }}>+</Text>
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push("/novo");
          },
        }}
      />
      <Tabs.Screen
        name="historico"
        options={{
          title: "Meus casos",
          tabBarIcon: icon("📜"),
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.sideA, color: colors.text, fontFamily: fonts.bold },
        }}
      />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: icon("👤") }} />
    </Tabs>
  );
}
