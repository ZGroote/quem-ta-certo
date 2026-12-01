import type React from "react";
import { Platform, type View } from "react-native";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import type { PublicCase } from "./types";

export async function shareVerdict(
  ref: React.RefObject<View | null>,
  c: PublicCase,
  url: string,
): Promise<void> {
  const text = `${c.nameA} x ${c.nameB}: quem tá certo? ${url}`;

  const target = ref as Parameters<typeof captureRef>[0];

  if (Platform.OS === "web") {
    const dataUri = await captureRef(target, {
      format: "png",
      quality: 1,
      result: "data-uri",
    });

    const blob = await (await fetch(dataUri)).blob();
    const filename = `quem-ta-certo-${c.id}.png`;
    const file = new File([blob], filename, { type: "image/png" });

    if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: c.title,
        text,
        url,
      });
      return;
    }

    if (typeof document !== "undefined") {
      const a = document.createElement("a");
      a.href = dataUri;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url).catch(() => {});
    }
    return;
  }

  const uri = await captureRef(target, {
    format: "png",
    quality: 1,
    result: "tmpfile",
  });

  await Sharing.shareAsync(uri, {
    mimeType: "image/png",
    dialogTitle: text,
  });
}
