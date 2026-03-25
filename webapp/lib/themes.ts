export const APP_THEMES = [
  { id: "obsidian", label: "Obsidian", color: "#202225" },
  { id: "light", label: "Light", color: "#ffffff" },
  { id: "galaxy", label: "Galaxy Neon", color: "#6f7cff" },
  { id: "midnight", label: "Midnight", color: "#0f141f" },
  { id: "paper", label: "Soft Paper", color: "#f8fafc" },
] as const;

export type AppThemeId = (typeof APP_THEMES)[number]["id"];

export const DEFAULT_THEME: AppThemeId = "obsidian";
