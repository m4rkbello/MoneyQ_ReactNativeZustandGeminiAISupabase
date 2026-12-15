export const Brand = { aubergine: "#331B3F", sage: "#ACC7B4" };
export const a = (hex: string, opacity: number) =>
  hex +
  Math.round(opacity * 255)
    .toString(16)
    .padStart(2, "0");

const palette = {
  background: Brand.aubergine,
  card: a(Brand.sage, 0.12),
  text: Brand.sage,
  placeholder: a(Brand.sage, 0.65),
  border: a(Brand.sage, 0.28),
  focus: Brand.sage,
  button: Brand.sage,
  buttonText: Brand.aubergine,
  link: Brand.sage,
  error: "#FF8A80", // only for errors; set to Brand.sage if you want strictly two colors
  accent: Brand.sage,
  drawer: Brand.aubergine,
  activeBg: a(Brand.sage, 0.2),
  activeText: Brand.sage,
};
export const AuthColors = { light: palette, dark: palette };
