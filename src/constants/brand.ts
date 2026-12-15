export const Brand = { aubergine: "#331B3F", sage: "#ACC7B4" };

export const a = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

const glass = {
  background: "#1F0F28",
  card: a(Brand.sage, 0.1),
  text: "#EAF3EC",
  placeholder: a(Brand.sage, 0.65),
  border: a(Brand.sage, 0.28),
  focus: Brand.sage,
  button: Brand.sage,
  buttonText: Brand.aubergine,
  link: Brand.sage,
  error: "#FF8A80",
  accent: Brand.sage,
  drawer: "#2A1634",
  activeBg: "#4A2D59",
  activeText: Brand.sage,
};
export const AuthColors = { light: glass, dark: glass };
