import { useWindowDimensions } from "react-native";

export const theme = {
  // Ambergine (deep aubergine purples)
  amber900: "#1A0A24",
  amber800: "#2A1038",
  amber700: "#3D1A52",
  amber500: "#6B3A85",
  amber300: "#C9A3DB", // light ambergine tint

  // Sage (soft greens)
  sage500: "#8FA383",
  sage400: "#A9BB9C",
  sage200: "#D3DECB",

  text: "#F5F0F8",
  textDim: "rgba(245,240,248,0.65)",

  glass: "rgba(255,255,255,0.08)",
  glassBorder: "rgba(255,255,255,0.18)",
};

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 768;
  const scale = Math.min(Math.max(width / 390, 0.85), 1.2);
  const s = (n: number) => Math.round(n * scale);
  // tablets have a permanent 300px drawer, so count only the space left
  const space = width - (isTablet ? 300 : 0);
  const cols = space >= 900 ? 3 : space >= 600 ? 2 : 1;
  const contentMax = isTablet ? 960 : undefined;
  return { width, height, isTablet, s, cols, contentMax };
}

export const colors = {
  bg: "#1F0F28",
  card: "#2A1634",
  raised: "#3A2147",
  border: "rgba(172,199,180,0.28)",
  text: "#EAF3EC",
  sub: "rgba(234,243,236,0.65)",
  primary: "#4A2D59",
  danger: "#FF8A80",
  ok: "#ACC7B4",
  warn: "#F2C879",
};
