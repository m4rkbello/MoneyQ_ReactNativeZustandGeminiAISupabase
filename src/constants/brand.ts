export const Brand = {
  cobalt: "#00539C",
  apricot: "#EEA47F",
};

export const AuthColors = {
  light: {
    background: "#FDF6F2", // warm off-white, apricot tint
    card: "#FFFFFF",
    text: "#0A1F33",
    placeholder: "#6B7C8C",
    border: "#D5DDE6",
    focus: Brand.cobalt,
    button: Brand.cobalt,
    buttonText: "#FFFFFF",
    link: Brand.cobalt,
    error: "#B42318", // red, so expenses don't look like the apricot accent
    accent: "#C4663A", // darker apricot, readable on light
  },
  dark: {
    background: "#07182A", // deep navy from cobalt
    card: "#0E2740",
    text: "#F3F6FA",
    placeholder: "#8FA3B8",
    border: "#25435F",
    focus: Brand.apricot,
    button: Brand.apricot, // cobalt is too dark on navy
    buttonText: "#1A0F08",
    link: Brand.apricot,
    error: "#FF8A80",
    accent: Brand.apricot,
  },
};
