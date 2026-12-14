export const Brand = {
  aubergine: "#331B3F",
  sage: "#ACC7B4",
};

export const AuthColors = {
  light: {
    background: "#F3F8F4", // very light sage
    card: "#FFFFFF",
    text: Brand.aubergine,
    placeholder: "#6E5C78",
    border: "#CFE0D4",
    focus: Brand.aubergine,
    button: Brand.aubergine,
    buttonText: Brand.sage, // 8.45:1 contrast
    link: Brand.aubergine,
    error: "#B42318",
    accent: "#5E3A70",
    drawer: "#FFFFFF", // sidebar background
    activeBg: "#DCEBE1", // selected item highlight
    activeText: Brand.aubergine, // selected item text and icon
  },
  dark: {
    background: "#1F0F28", // deeper aubergine
    card: Brand.aubergine,
    text: "#EAF3EC",
    placeholder: "#A894B3",
    border: "#4A2D59",
    focus: Brand.sage,
    button: Brand.sage,
    buttonText: Brand.aubergine,
    link: Brand.sage,
    error: "#FF8A80",
    accent: Brand.sage,
    drawer: "#2A1634",
    activeBg: "#4A2D59",
    activeText: Brand.sage,
  },
};
