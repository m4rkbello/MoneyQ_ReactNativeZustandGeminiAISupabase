import "@/global.css";

import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#331B3F",
    background: "#F3F8F4",
    backgroundElement: "#FFFFFF",
    backgroundSelected: "#DCEAE0",
    textSecondary: "#6E5C78",
    link: "#331B3F",
  },
  dark: {
    text: "#EAF3EC",
    background: "#1F0F28",
    backgroundElement: "#331B3F",
    backgroundSelected: "#4A2D59",
    textSecondary: "#A894B3",
    link: "#ACC7B4",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
