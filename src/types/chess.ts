import type { BoardThemeId, PieceThemeId } from "./database";

export type AIDifficulty = "beginner" | "intermediate" | "advanced" | "expert";

export interface DifficultyConfig {
  id: AIDifficulty;
  labelKey: string;
  eloEstimate: number;
  stockfishSkill: number;
  depth: number;
  moveTimeMs: number;
  randomness: number;
}

export const AI_DIFFICULTIES: Record<AIDifficulty, DifficultyConfig> = {
  beginner: {
    id: "beginner",
    labelKey: "play.difficulty.beginner",
    eloEstimate: 800,
    stockfishSkill: 1,
    depth: 2,
    moveTimeMs: 250,
    randomness: 0.35,
  },
  intermediate: {
    id: "intermediate",
    labelKey: "play.difficulty.intermediate",
    eloEstimate: 1250,
    stockfishSkill: 6,
    depth: 5,
    moveTimeMs: 500,
    randomness: 0.12,
  },
  advanced: {
    id: "advanced",
    labelKey: "play.difficulty.advanced",
    eloEstimate: 1750,
    stockfishSkill: 13,
    depth: 9,
    moveTimeMs: 900,
    randomness: 0.03,
  },
  expert: {
    id: "expert",
    labelKey: "play.difficulty.expert",
    eloEstimate: 2300,
    stockfishSkill: 20,
    depth: 13,
    moveTimeMs: 1400,
    randomness: 0,
  },
};

export interface TimeControlOption {
  id: string;
  label: string;
  category: "bullet" | "blitz" | "rapid" | "classical" | "unlimited";
  initialSec: number;
  incrementSec: number;
}

export const TIME_CONTROLS: TimeControlOption[] = [
  { id: "1+0", label: "1+0 Bullet", category: "bullet", initialSec: 60, incrementSec: 0 },
  { id: "3+2", label: "3+2 Blitz", category: "blitz", initialSec: 180, incrementSec: 2 },
  { id: "5+0", label: "5+0 Blitz", category: "blitz", initialSec: 300, incrementSec: 0 },
  { id: "10+0", label: "10+0 Rapid", category: "rapid", initialSec: 600, incrementSec: 0 },
  { id: "15+10", label: "15+10 Rapid", category: "rapid", initialSec: 900, incrementSec: 10 },
  { id: "30+0", label: "30+0 Classical", category: "classical", initialSec: 1800, incrementSec: 0 },
  { id: "unlimited", label: "No Timer", category: "unlimited", initialSec: 0, incrementSec: 0 },
];

export interface BoardThemeConfig {
  id: BoardThemeId;
  name: string;
  lightSquare: string;
  darkSquare: string;
  selectedSquare: string;
  lastMoveSquare: string;
  coordColorLight: string;
  coordColorDark: string;
  borderColor: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeConfig> = {
  "obsidian-gold": {
    id: "obsidian-gold",
    name: "Obsidian & Gold",
    lightSquare: "#EAE0C8",
    darkSquare: "#3A3122",
    selectedSquare: "rgba(212, 175, 55, 0.58)",
    lastMoveSquare: "rgba(212, 175, 55, 0.34)",
    coordColorLight: "#3A3122",
    coordColorDark: "#D4AF37",
    borderColor: "#D4AF37",
  },
  "royal-walnut": {
    id: "royal-walnut",
    name: "Royal Walnut",
    lightSquare: "#F0D9B5",
    darkSquare: "#8B5E3C",
    selectedSquare: "rgba(230, 185, 65, 0.6)",
    lastMoveSquare: "rgba(230, 185, 65, 0.36)",
    coordColorLight: "#6B4226",
    coordColorDark: "#F0D9B5",
    borderColor: "#B5854D",
  },
  "emerald-slate": {
    id: "emerald-slate",
    name: "Emerald Slate",
    lightSquare: "#E8ECE2",
    darkSquare: "#2E5A44",
    selectedSquare: "rgba(212, 175, 55, 0.55)",
    lastMoveSquare: "rgba(212, 175, 55, 0.32)",
    coordColorLight: "#2E5A44",
    coordColorDark: "#E8ECE2",
    borderColor: "#3D7358",
  },
  "midnight-marble": {
    id: "midnight-marble",
    name: "Midnight Marble",
    lightSquare: "#CBD5E1",
    darkSquare: "#1E293B",
    selectedSquare: "rgba(212, 175, 55, 0.55)",
    lastMoveSquare: "rgba(56, 189, 248, 0.3)",
    coordColorLight: "#1E293B",
    coordColorDark: "#CBD5E1",
    borderColor: "#475569",
  },
};

export interface PieceThemeConfig {
  id: PieceThemeId;
  name: string;
  whiteFill: string;
  whiteStroke: string;
  whiteAccent: string;
  blackFill: string;
  blackStroke: string;
  blackAccent: string;
}

export const PIECE_THEMES: Record<PieceThemeId, PieceThemeConfig> = {
  "royal-staunton": {
    id: "royal-staunton",
    name: "Royal Staunton",
    whiteFill: "#FAF5E8",
    whiteStroke: "#231F18",
    whiteAccent: "#D4AF37",
    blackFill: "#181820",
    blackStroke: "#D4AF37",
    blackAccent: "#D4AF37",
  },
  "imperial-gold": {
    id: "imperial-gold",
    name: "Imperial Gold & Ivory",
    whiteFill: "#F5D97B",
    whiteStroke: "#4E380B",
    whiteAccent: "#FFF5D6",
    blackFill: "#14131A",
    blackStroke: "#9E7B1C",
    blackAccent: "#D4AF37",
  },
  "neo-minimal": {
    id: "neo-minimal",
    name: "Neo Contrast",
    whiteFill: "#FFFFFF",
    whiteStroke: "#0F172A",
    whiteAccent: "#94A3B8",
    blackFill: "#27272A",
    blackStroke: "#E4E4E7",
    blackAccent: "#A1A1AA",
  },
};

export interface PromotionChoice {
  from: string;
  to: string;
  color: "w" | "b";
}
