// Brand "Cartaz Rubber Hose": yellow poster, ink outlines, hard shadows, coral vs blue for the two sides.
export const colors = {
  bg: "#FFD74B", // amarelo caos
  card: "#FFF8ED", // papel oficial
  border: "#191919", // preto sentença (every outline)
  text: "#191919",
  muted: "#5C5240",
  accent: "#3D4FD6", // readable blue for highlights on yellow/paper
  accentStrong: "#191919", // primary buttons: ink pill
  onAccent: "#FFF8ED", // text on accentStrong / side colors
  sideA: "#FF6854", // coral treta
  sideB: "#6579EF", // azul argumento
  win: "#B7EF76", // verde vitória
  skin: "#FFE2B8",
};

// Hard offset shadow (no blur: cheap to paint, neobrutal look).
export const hardShadow = (n = 4) => `${n}px ${n}px 0 ${colors.border}`;

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };

// With custom fonts, set fontFamily per weight; fontWeight alone doesn't pick a weight on Android.
export const fonts = {
  regular: "SpaceGrotesk_400Regular",
  semibold: "SpaceGrotesk_500Medium",
  bold: "SpaceGrotesk_700Bold",
  extrabold: "SpaceGrotesk_700Bold",
  black: "BowlbyOne_400Regular", // poster display face
  mono: "IBMPlexMono_500Medium",
};
