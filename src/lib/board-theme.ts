"use client";

export const BOARD_THEMES = [
  { id: "periwinkle", label: "Periwinkle", light: "#e6eaf6", dark: "#8593cc" },
  { id: "sea", label: "Sea", light: "#e3f1ef", dark: "#5fa39b" },
  { id: "rose", label: "Rose", light: "#f8e7ea", dark: "#d48797" },
  { id: "slate", label: "Slate", light: "#e4e6ea", dark: "#7d8696" },
] as const;

export type BoardThemeId = (typeof BOARD_THEMES)[number]["id"];

const KEY = "fdcp:board";
const listeners = new Set<() => void>();

export function getBoardTheme(): BoardThemeId {
  const v = typeof document === "undefined" ? null : document.documentElement.dataset.board;
  return BOARD_THEMES.some((t) => t.id === v) ? (v as BoardThemeId) : "periwinkle";
}

export function setBoardTheme(id: BoardThemeId) {
  const root = document.documentElement;
  if (id === "periwinkle") delete root.dataset.board;
  else root.dataset.board = id;
  try {
    if (id === "periwinkle") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, id);
  } catch {
    // private mode: the choice lasts for this page only
  }
  listeners.forEach((l) => l());
}

export function subscribeBoardTheme(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
