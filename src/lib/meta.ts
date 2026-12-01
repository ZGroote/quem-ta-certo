// Link-preview metadata shared by routes (WhatsApp, Instagram, X read og:* tags).
import type { Metadata } from "expo-server";

const SITE = "Quem Tá Certo?";
const DESC = "Você discute. A gente julga. Conte sua versão da treta e deixe a IA decidir quem tem razão.";

export function siteMeta(request: { url: string } | undefined, over: { title?: string; description?: string; path?: string } = {}): Metadata {
  const origin = process.env.EXPO_PUBLIC_SITE_URL || (request ? new URL(request.url).origin : "");
  const title = over.title ? `${over.title} | ${SITE}` : `${SITE} Você discute. A gente julga.`;
  const description = over.description ?? DESC;
  const image = { url: `${origin}/og.png`, width: 1200, height: 630, alt: SITE };
  return {
    title,
    description,
    openGraph: { title, description, siteName: SITE, locale: "pt_BR", type: "website", url: `${origin}${over.path ?? ""}`, images: image },
    twitter: { card: "summary_large_image", title, description, images: image },
  } as Metadata;
}
