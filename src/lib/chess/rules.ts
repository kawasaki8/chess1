import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import type { GameResult, GameTermination } from "../../types/database";

export interface GameOutcome {
  isOver: boolean;
  result: GameResult;
  termination: GameTermination | null;
  winnerColor: "w" | "b" | null;
}

export interface CapturedSummary {
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
  materialDiffWhite: number;
}

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const STARTING_COUNTS: Record<Exclude<PieceSymbol, "k">, number> = {
  p: 8,
  n: 2,
  b: 2,
  r: 2,
  q: 1,
};

export function getLegalMovesForSquare(chess: Chess, square: Square): Move[] {
  return chess.moves({ square, verbose: true });
}

export function isPromotionMove(chess: Chess, from: Square, to: Square): boolean {
  const moves = chess.moves({ square: from, verbose: true });
  return moves.some((m) => m.to === to && Boolean(m.promotion));
}

export function evaluateGameOutcome(chess: Chess): GameOutcome {
  if (!chess.isGameOver()) {
    return { isOver: false, result: "*", termination: null, winnerColor: null };
  }

  if (chess.isCheckmate()) {
    const winnerColor = chess.turn() === "w" ? "b" : "w";
    return {
      isOver: true,
      result: winnerColor === "w" ? "1-0" : "0-1",
      termination: "checkmate",
      winnerColor,
    };
  }

  if (chess.isStalemate()) {
    return { isOver: true, result: "1/2-1/2", termination: "stalemate", winnerColor: null };
  }

  if (chess.isInsufficientMaterial()) {
    return { isOver: true, result: "1/2-1/2", termination: "insufficient_material", winnerColor: null };
  }

  if (chess.isThreefoldRepetition()) {
    return { isOver: true, result: "1/2-1/2", termination: "threefold_repetition", winnerColor: null };
  }

  return { isOver: true, result: "1/2-1/2", termination: "fifty_move", winnerColor: null };
}

export function findCheckedKingSquare(chess: Chess): Square | null {
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.type === "k" && piece.color === turn) {
        return piece.square;
      }
    }
  }
  return null;
}

export function getCapturedPieces(chess: Chess): CapturedSummary {
  const board = chess.board();
  const currentWhite: Record<Exclude<PieceSymbol, "k">, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const currentBlack: Record<Exclude<PieceSymbol, "k">, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };

  for (const row of board) {
    for (const cell of row) {
      if (!cell || cell.type === "k") continue;
      if (cell.color === "w") {
        currentWhite[cell.type] += 1;
      } else {
        currentBlack[cell.type] += 1;
      }
    }
  }

  const order: Array<Exclude<PieceSymbol, "k">> = ["q", "r", "b", "n", "p"];
  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];

  for (const type of order) {
    const blackLost = Math.max(0, STARTING_COUNTS[type] - currentBlack[type]);
    for (let i = 0; i < blackLost; i++) capturedByWhite.push(type);

    const whiteLost = Math.max(0, STARTING_COUNTS[type] - currentWhite[type]);
    for (let i = 0; i < whiteLost; i++) capturedByBlack.push(type);
  }

  let whiteMaterial = 0;
  let blackMaterial = 0;
  for (const type of order) {
    whiteMaterial += currentWhite[type] * PIECE_VALUES[type];
    blackMaterial += currentBlack[type] * PIECE_VALUES[type];
  }

  return {
    capturedByWhite,
    capturedByBlack,
    materialDiffWhite: whiteMaterial - blackMaterial,
  };
}

export interface MovePair {
  moveNumber: number;
  white?: string;
  black?: string;
}

export function groupMovesIntoPairs(sans: string[]): MovePair[] {
  const pairs: MovePair[] = [];
  for (let i = 0; i < sans.length; i += 2) {
    pairs.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: sans[i],
      black: sans[i + 1],
    });
  }
  return pairs;
}

export function formatClockMs(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.ceil(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (clamped < 10_000 && clamped > 0) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${minutes}:${String(Math.floor(clamped / 1000) % 60).padStart(2, "0")}.${tenths}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
