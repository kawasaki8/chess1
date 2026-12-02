import { Chess, type Move, type PieceSymbol } from "chess.js";
import type { AIDifficulty } from "../../types/chess";
import { AI_DIFFICULTIES } from "../../types/chess";

const PIECE_SCORE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at index 0 to rank 1 at index 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 22, 22, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

function getPstBonus(type: PieceSymbol, color: "w" | "b", row: number, col: number): number {
  const r = color === "w" ? row : 7 - row;
  switch (type) {
    case "p":
      return PAWN_PST[r][col];
    case "n":
      return KNIGHT_PST[r][col];
    case "b":
      return BISHOP_PST[r][col];
    case "k":
      return KING_MID_PST[r][col];
    case "r":
      return r === 1 ? 15 : 0;
    case "q":
      return 0;
  }
}

export function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === "w" ? -100000 : 100000;
  }
  if (chess.isDraw()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const val = PIECE_SCORE[piece.type] + getPstBonus(piece.type, piece.color, r, c);
      score += piece.color === "w" ? val : -val;
    }
  }

  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => {
    const scoreA =
      (a.captured ? PIECE_SCORE[a.captured] * 10 - PIECE_SCORE[a.piece] : 0) +
      (a.promotion ? 800 : 0) +
      (a.san.includes("+") ? 45 : 0);
    const scoreB =
      (b.captured ? PIECE_SCORE[b.captured] * 10 - PIECE_SCORE[b.piece] : 0) +
      (b.promotion ? 800 : 0) +
      (b.san.includes("+") ? 45 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    const evalScore = evaluateBoard(chess);
    // Prefer faster checkmates
    if (evalScore > 90000) return evalScore + depth;
    if (evalScore < -90000) return evalScore - depth;
    return evalScore;
  }

  const moves = orderMoves(chess.moves({ verbose: true }));

  if (maximizingWhite) {
    let best = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function pickFallbackEngineMove(fen: string, difficulty: AIDifficulty): string | null {
  const chess = new Chess(fen);
  const legalMoves = orderMoves(chess.moves({ verbose: true }));
  if (legalMoves.length === 0) return null;

  const config = AI_DIFFICULTIES[difficulty];
  const searchDepth = Math.min(config.depth, 3); // Keep synchronous JS fast (<80ms)
  const maximizingWhite = chess.turn() === "w";

  // Beginner occasionally picks among top 3 moves
  const scored: Array<{ uci: string; score: number }> = [];

  for (const move of legalMoves) {
    chess.move(move);
    const score = minimax(chess, searchDepth - 1, -Infinity, Infinity, !maximizingWhite);
    chess.undo();
    const uci = `${move.from}${move.to}${move.promotion ?? ""}`;
    scored.push({ uci, score });
  }

  scored.sort((a, b) => (maximizingWhite ? b.score - a.score : a.score - b.score));

  if (config.randomness > 0 && scored.length > 1 && Math.random() < config.randomness) {
    const poolSize = Math.min(3, scored.length);
    return scored[Math.floor(Math.random() * poolSize)].uci;
  }

  return scored[0].uci;
}
