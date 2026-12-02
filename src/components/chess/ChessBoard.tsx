"use client";

import React, { useMemo, useRef, useState } from "react";
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import { BOARD_THEMES, PIECE_THEMES, type PromotionChoice } from "@/types/chess";
import type { BoardThemeId, PieceThemeId } from "@/types/database";
import { findCheckedKingSquare, getLegalMovesForSquare, isPromotionMove } from "@/lib/chess/rules";
import { ChessPieceSvg } from "./ChessPieces";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"] as const;

interface ChessBoardProps {
  fen: string;
  orientation?: "w" | "b";
  interactive?: boolean;
  allowedColor?: "w" | "b" | "both";
  lastMove?: { from: string; to: string } | null;
  boardThemeId?: BoardThemeId;
  pieceThemeId?: PieceThemeId;
  onMove: (move: { from: Square; to: Square; promotion?: PieceSymbol }) => boolean | Promise<boolean>;
}

export function ChessBoard({
  fen,
  orientation = "w",
  interactive = true,
  allowedColor = "both",
  lastMove = null,
  boardThemeId = "obsidian-gold",
  pieceThemeId = "royal-staunton",
  onMove,
}: ChessBoardProps) {
  const boardTheme = BOARD_THEMES[boardThemeId] ?? BOARD_THEMES["obsidian-gold"];
  const pieceTheme = PIECE_THEMES[pieceThemeId] ?? PIECE_THEMES["royal-staunton"];

  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PromotionChoice | null>(null);
  const [dragState, setDragState] = useState<{
    from: Square;
    piece: { type: PieceSymbol; color: "w" | "b" };
    x: number;
    y: number;
  } | null>(null);

  const boardRef = useRef<HTMLDivElement | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const checkedKingSquare = useMemo(() => findCheckedKingSquare(chess), [chess]);

  const legalTargets = useMemo(() => {
    const map = new Map<Square, Move>();
    if (!selectedSquare) return map;
    const moves = getLegalMovesForSquare(chess, selectedSquare);
    for (const m of moves) {
      map.set(m.to, m);
    }
    return map;
  }, [chess, selectedSquare]);

  const orderedRanks = orientation === "w" ? RANKS : [...RANKS].reverse();
  const orderedFiles = orientation === "w" ? FILES : [...FILES].reverse();

  const canControlPiece = (pieceColor: "w" | "b") => {
    if (!interactive) return false;
    if (chess.isGameOver()) return false;
    if (pieceColor !== chess.turn()) return false;
    if (allowedColor !== "both" && pieceColor !== allowedColor) return false;
    return true;
  };

  const attemptMove = (from: Square, to: Square) => {
    if (isPromotionMove(chess, from, to)) {
      const piece = chess.get(from);
      if (piece) {
        setPendingPromotion({ from, to, color: piece.color });
        setSelectedSquare(null);
        return;
      }
    }
    const ok = onMove({ from, to });
    if (ok) {
      setSelectedSquare(null);
    }
  };

  const handleSquareClick = (square: Square) => {
    if (!interactive || chess.isGameOver()) return;

    // If clicking a legal destination for the selected piece
    if (selectedSquare && legalTargets.has(square)) {
      attemptMove(selectedSquare, square);
      return;
    }

    const piece = chess.get(square);
    if (piece && canControlPiece(piece.color)) {
      setSelectedSquare((prev) => (prev === square ? null : square));
      return;
    }

    setSelectedSquare(null);
  };

  const getSquareFromPoint = (clientX: number, clientY: number): Square | null => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const colIdx = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)));
    const rowIdx = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)));
    const file = orderedFiles[colIdx];
    const rank = orderedRanks[rowIdx];
    return `${file}${rank}` as Square;
  };

  const handlePointerDown = (e: React.PointerEvent, square: Square) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const piece = chess.get(square);
    if (!piece || !canControlPiece(piece.color)) return;

    setSelectedSquare(square);
    setDragState({
      from: square,
      piece: { type: piece.type, color: piece.color },
      x: e.clientX,
      y: e.clientY,
    });
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragState) return;
    const targetSquare = getSquareFromPoint(e.clientX, e.clientY);
    const from = dragState.from;
    setDragState(null);

    if (targetSquare && targetSquare !== from) {
      const legal = getLegalMovesForSquare(chess, from).some((m) => m.to === targetSquare);
      if (legal) {
        attemptMove(from, targetSquare);
      }
    }
  };

  return (
    <div className="relative w-full max-w-[560px] mx-auto select-none">
      <div
        ref={boardRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDragState(null)}
        style={{ borderColor: boardTheme.borderColor }}
        className="relative aspect-square w-full overflow-hidden rounded-xl border-2 shadow-2xl touch-none"
        role="grid"
        aria-label="Chessboard"
      >
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {orderedRanks.map((rank, rIdx) =>
            orderedFiles.map((file, fIdx) => {
              const square = `${file}${rank}` as Square;
              const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
              const piece = chess.get(square);
              const isSelected = selectedSquare === square;
              const isLegalTarget = legalTargets.has(square);
              const isLastMove = lastMove?.from === square || lastMove?.to === square;
              const isCheckedKing = checkedKingSquare === square;
              const isDraggedSource = dragState?.from === square;

              let bg = isLight ? boardTheme.lightSquare : boardTheme.darkSquare;
              if (isLastMove) {
                bg = isLight ? boardTheme.lightSquare : boardTheme.darkSquare;
              }

              return (
                <button
                  key={square}
                  type="button"
                  onClick={() => handleSquareClick(square)}
                  onPointerDown={(e) => handlePointerDown(e, square)}
                  style={{ backgroundColor: bg }}
                  className="relative flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                  aria-label={`Square ${square}${piece ? ` ${piece.color === "w" ? "White" : "Black"} ${piece.type}` : ""}`}
                >
                  {/* Last move overlay */}
                  {isLastMove && (
                    <span
                      className="pointer-events-none absolute inset-0"
                      style={{ backgroundColor: boardTheme.lastMoveSquare }}
                    />
                  )}

                  {/* Selected square overlay */}
                  {isSelected && (
                    <span
                      className="pointer-events-none absolute inset-0"
                      style={{ backgroundColor: boardTheme.selectedSquare }}
                    />
                  )}

                  {/* King in check pulse */}
                  {isCheckedKing && (
                    <span
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(185,28,28,0.45) 65%, transparent 100%)",
                      }}
                    />
                  )}

                  {/* Rank coordinate on left edge */}
                  {fIdx === 0 && (
                    <span
                      style={{
                        color: isLight ? boardTheme.coordColorLight : boardTheme.coordColorDark,
                      }}
                      className="pointer-events-none absolute left-1 top-0.5 text-[10px] font-bold opacity-75"
                    >
                      {rank}
                    </span>
                  )}

                  {/* File coordinate on bottom edge */}
                  {rIdx === 7 && (
                    <span
                      style={{
                        color: isLight ? boardTheme.coordColorLight : boardTheme.coordColorDark,
                      }}
                      className="pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-bold opacity-75"
                    >
                      {file}
                    </span>
                  )}

                  {/* Legal move indicator */}
                  {isLegalTarget && !piece && (
                    <span className="pointer-events-none z-10 h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-full bg-[#D4AF37]/80 shadow-[0_0_8px_rgba(212,175,55,0.6)]" />
                  )}

                  {/* Legal capture ring */}
                  {isLegalTarget && piece && (
                    <span className="pointer-events-none absolute inset-1 z-10 rounded-full border-[3px] border-[#D4AF37]/85" />
                  )}

                  {/* Piece SVG */}
                  {piece && !isDraggedSource && (
                    <span className="relative z-10 h-[84%] w-[84%] transition-transform duration-100">
                      <ChessPieceSvg type={piece.type} color={piece.color} theme={pieceTheme} />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Pawn Promotion Modal */}
        {pendingPromotion && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="luxury-card rounded-2xl p-4 sm:p-5 text-center border border-[#D4AF37]/50 max-w-xs w-full">
              <p className="font-display text-sm font-bold tracking-wider text-[#D4AF37] mb-3">
                Promote Pawn
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(["q", "r", "b", "n"] as PieceSymbol[]).map((promo) => (
                  <button
                    key={promo}
                    type="button"
                    onClick={() => {
                      const choice = pendingPromotion;
                      setPendingPromotion(null);
                      onMove({
                        from: choice.from as Square,
                        to: choice.to as Square,
                        promotion: promo,
                      });
                    }}
                    className="aspect-square rounded-xl border border-[#D4AF37]/35 bg-[#1A1A24] p-2 hover:bg-[#D4AF37]/20 hover:border-[#D4AF37] transition-all"
                    aria-label={`Promote to ${promo}`}
                  >
                    <ChessPieceSvg
                      type={promo}
                      color={pendingPromotion.color}
                      theme={pieceTheme}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating dragged piece */}
      {dragState && (
        <div
          className="pointer-events-none fixed z-50 h-14 w-14 -translate-x-1/2 -translate-y-1/2"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <ChessPieceSvg
            type={dragState.piece.type}
            color={dragState.piece.color}
            theme={pieceTheme}
          />
        </div>
      )}
    </div>
  );
}
