// The app's tabs, defined once for the phone tab bar and Quick view's.
export const accent = "#E04E00";
export const accentTint = "#FFE3D1";

export const TABS = [
  { name: "index", title: "Hoje", sf: { default: "sun.max", selected: "sun.max.fill" }, md: "light_mode", web: "light_mode" },
  { name: "cronograma", title: "Cronograma", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "noticias", title: "Notícias", sf: { default: "newspaper", selected: "newspaper.fill" }, md: "newspaper", web: "newspaper" },
] as const;
