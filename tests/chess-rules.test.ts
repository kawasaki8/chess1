import test from "node:test";
import assert from "node:assert/strict";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import {
  evaluateGameOutcome,
  findCheckedKingSquare,
  formatClockMs,
  getCapturedPieces,
  getLegalMovesForSquare,
  groupMovesIntoPairs,
  isPromotionMove,
} from "../src/lib/chess/rules";
import { pickFallbackEngineMove } from "../src/lib/engine/fallbackEngine";
import { ACADEMY_ITEMS } from "../src/lib/academy/curriculum";
import { TRANSLATIONS } from "../src/lib/i18n/translations";

test("Chess rules: castling, en passant, promotion, checkmate, stalemate, insufficient material", () => {
  // 1. Kingside castling
  const castleGame = new Chess("r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4");
  const castleMoves = getLegalMovesForSquare(castleGame, "e1");
  assert.ok(castleMoves.some((m) => m.to === "g1"), "White should be able to castle kingside");
  castleGame.move({ from: "e1", to: "g1" });
  assert.equal(castleGame.get("f1")?.type, "r");

  // 2. En passant
  const epGame = new Chess("rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2");
  const epMoves = getLegalMovesForSquare(epGame, "e5");
  assert.ok(epMoves.some((m) => m.to === "d6" && m.flags.includes("e")), "En passant capture should be legal");
  epGame.move({ from: "e5", to: "d6" });
  assert.equal(epGame.get("d5"), undefined, "Captured pawn on d5 should be removed after en passant");

  // 3. Pawn promotion detection & execution
  const promoGame = new Chess("6k1/4P3/6K1/8/8/8/8/8 w - - 0 1");
  assert.equal(isPromotionMove(promoGame, "e7", "e8"), true);
  promoGame.move({ from: "e7", to: "e8", promotion: "q" });
  assert.equal(promoGame.get("e8")?.type, "q");

  // 4. Checkmate detection (Fool's mate)
  const mateGame = new Chess();
  mateGame.move("f3");
  mateGame.move("e5");
  mateGame.move("g4");
  mateGame.move("Qh4#");
  const mateOutcome = evaluateGameOutcome(mateGame);
  assert.equal(mateOutcome.isOver, true);
  assert.equal(mateOutcome.result, "0-1");
  assert.equal(mateOutcome.termination, "checkmate");
  assert.equal(findCheckedKingSquare(mateGame), "e1");

  // 5. Stalemate detection
  const staleGame = new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
  const staleOutcome = evaluateGameOutcome(staleGame);
  assert.equal(staleOutcome.isOver, true);
  assert.equal(staleOutcome.result, "1/2-1/2");
  assert.equal(staleOutcome.termination, "stalemate");

  // 6. Insufficient material detection
  const insuffGame = new Chess("4k3/8/8/8/8/8/4N3/4K3 w - - 0 1");
  const insuffOutcome = evaluateGameOutcome(insuffGame);
  assert.equal(insuffOutcome.isOver, true);
  assert.equal(insuffOutcome.termination, "insufficient_material");
});

test("Captured pieces, move pairs, and clock formatting", () => {
  const game = new Chess();
  game.move("e4");
  game.move("d5");
  game.move("exd5");
  const captured = getCapturedPieces(game);
  assert.deepEqual(captured.capturedByWhite, ["p"]);
  assert.equal(captured.materialDiffWhite, 1);

  const pairs = groupMovesIntoPairs(game.history());
  assert.equal(pairs.length, 2);
  assert.equal(pairs[0].white, "e4");
  assert.equal(pairs[0].black, "d5");
  assert.equal(pairs[1].white, "exd5");

  assert.equal(formatClockMs(600_000), "10:00");
  assert.equal(formatClockMs(5_400), "0:05.4");
});

test("AI fallback engine returns legal moves across all difficulty levels and finds mate in 1", () => {
  const startFen = new Chess().fen();
  for (const level of ["beginner", "intermediate", "advanced", "expert"] as const) {
    const uci = pickFallbackEngineMove(startFen, level);
    assert.ok(uci && uci.length >= 4, `Expected legal UCI move for ${level}`);
    const verify = new Chess(startFen);
    const res = verify.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: (uci.length > 4 ? uci.slice(4, 5) : undefined) as PieceSymbol | undefined,
    });
    assert.ok(res, `Move ${uci} should be legal`);
  }

  // Expert must find mate in 1
  const mateInOneFen = "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1";
  const best = pickFallbackEngineMove(mateInOneFen, "expert");
  assert.equal(best, "d1d8");
});

test("Academy curriculum: every lesson, opening, and puzzle FEN + solution move is 100% legal", () => {
  for (const item of ACADEMY_ITEMS) {
    const chess = new Chess(item.fen);
    assert.ok(item.solutionUci.length > 0, `${item.id} must have at least one solution move`);
    for (const uci of item.solutionUci) {
      const moved = chess.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        promotion: (uci.length > 4 ? uci.slice(4, 5) : undefined) as PieceSymbol | undefined,
      });
      assert.ok(moved, `Academy item ${item.id} move ${uci} must be legal from ${item.fen}`);
    }
  }
});

test("i18n translations contain matching keys across English, Uzbek, and Russian", () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const uzKeys = Object.keys(TRANSLATIONS.uz).sort();
  const ruKeys = Object.keys(TRANSLATIONS.ru).sort();
  assert.deepEqual(uzKeys, enKeys, "Uzbek translation keys must match English keys");
  assert.deepEqual(ruKeys, enKeys, "Russian translation keys must match English keys");
});
