"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import {
  Bot,
  Copy,
  Cpu,
  Flag,
  Handshake,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Swords,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";
import { ChessBoard } from "@/components/chess/ChessBoard";
import { ChessPieceSvg } from "@/components/chess/ChessPieces";
import { useApp } from "@/components/providers/AppProvider";
import { createClient } from "@/lib/supabase/client";
import {
  evaluateGameOutcome,
  formatClockMs,
  getCapturedPieces,
  groupMovesIntoPairs,
} from "@/lib/chess/rules";
import { playChessSound } from "@/lib/chess/sound";
import { stockfishEngine } from "@/lib/engine/stockfishEngine";
import {
  AI_DIFFICULTIES,
  PIECE_THEMES,
  TIME_CONTROLS,
  type AIDifficulty,
  type TimeControlOption,
} from "@/types/chess";
import type { GameRecord, GameResult, GameTermination, MoveRecord } from "@/types/database";

type PlayMode = "computer" | "local" | "online" | "private";
type ColorChoice = "white" | "black" | "random";

export function PlayArena() {
  const searchParams = useSearchParams();
  const initialRoomParam = searchParams.get("room");
  const { user, profile, preferences, setSoundEnabled, supabaseReady, t } = useApp();

  const [mode, setMode] = useState<PlayMode>(initialRoomParam ? "private" : "computer");
  const [difficulty, setDifficulty] = useState<AIDifficulty>("intermediate");
  const [colorChoice, setColorChoice] = useState<ColorChoice>("white");
  const [timeControl, setTimeControl] = useState<TimeControlOption>(TIME_CONTROLS[3]); // 10+0

  // Local / Computer game state
  const chessRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState<string>(chessRef.current.fen());
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [playerColor, setPlayerColor] = useState<"w" | "b">("w");
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const [aiThinking, setAiThinking] = useState(false);

  // Timers (ms)
  const [whiteMs, setWhiteMs] = useState<number>(timeControl.initialSec * 1000);
  const [blackMs, setBlackMs] = useState<number>(timeControl.initialSec * 1000);
  const [clockRunning, setClockRunning] = useState(false);

  // Outcome modal
  const [gameOverState, setGameOverState] = useState<{
    result: GameResult;
    termination: GameTermination;
    winnerLabel: string;
  } | null>(null);

  // Online / Private multiplayer state
  const [onlineGame, setOnlineGame] = useState<GameRecord | null>(null);
  const [joinCode, setJoinCode] = useState<string>(initialRoomParam?.toUpperCase() || "");
  const [searchingMatch, setSearchingMatch] = useState(false);
  const [opponentOnline, setOpponentOnline] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpBusy, setMpBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const pieceTheme = PIECE_THEMES[preferences.pieceTheme] ?? PIECE_THEMES["royal-staunton"];

  const isOnlineSession = (mode === "online" || mode === "private") && onlineGame !== null;

  const myOnlineColor: "w" | "b" | null = useMemo(() => {
    if (!onlineGame || !user) return null;
    if (onlineGame.white_id === user.id) return "w";
    if (onlineGame.black_id === user.id) return "b";
    return null;
  }, [onlineGame, user]);

  // Helper: trigger sound for move
  const triggerMoveSound = useCallback(
    (san: string, isCastle: boolean, isPromotion: boolean, isCapture: boolean, isOver: boolean) => {
      if (!preferences.soundEnabled) return;
      if (isOver) {
        playChessSound("gameOver", true);
      } else if (san.includes("+") || san.includes("#")) {
        playChessSound("check", true);
      } else if (isPromotion) {
        playChessSound("promote", true);
      } else if (isCastle) {
        playChessSound("castle", true);
      } else if (isCapture) {
        playChessSound("capture", true);
      } else {
        playChessSound("move", true);
      }
    },
    [preferences.soundEnabled]
  );

  // Start / Restart offline game (Computer or Local 2P)
  const startOfflineGame = useCallback(
    (nextMode: PlayMode = mode, nextColorChoice: ColorChoice = colorChoice, nextTime: TimeControlOption = timeControl) => {
      const fresh = new Chess();
      chessRef.current = fresh;
      setFen(fresh.fen());
      setMoveHistory([]);
      setLastMove(null);
      setGameOverState(null);
      setAiThinking(false);
      setMpError(null);

      const resolvedColor: "w" | "b" =
        nextMode === "local"
          ? "w"
          : nextColorChoice === "white"
            ? "w"
            : nextColorChoice === "black"
              ? "b"
              : Math.random() < 0.5
                ? "w"
                : "b";

      setPlayerColor(resolvedColor);
      setOrientation(resolvedColor);
      setWhiteMs(nextTime.initialSec * 1000);
      setBlackMs(nextTime.initialSec * 1000);
      setClockRunning(nextTime.initialSec > 0);
    },
    [mode, colorChoice, timeControl]
  );

  // Switch mode cleanly
  const handleModeChange = (nextMode: PlayMode) => {
    setMode(nextMode);
    setMpError(null);
    if (nextMode === "computer" || nextMode === "local") {
      setOnlineGame(null);
      setSearchingMatch(false);
      startOfflineGame(nextMode, colorChoice, timeControl);
    } else {
      setClockRunning(false);
      setAiThinking(false);
    }
  };

  // Clock ticker (offline + online active games with time control)
  useEffect(() => {
    const activeInitialSec = isOnlineSession
      ? onlineGame!.time_control_initial_sec
      : timeControl.initialSec;

    const shouldTick = isOnlineSession
      ? onlineGame!.status === "active" && activeInitialSec > 0
      : clockRunning && !gameOverState && activeInitialSec > 0 && moveHistory.length > 0;

    if (!shouldTick) return;

    const interval = setInterval(() => {
      const turn = chessRef.current.turn();
      if (turn === "w") {
        setWhiteMs((prev) => {
          const next = Math.max(0, prev - 100);
          if (next === 0 && !gameOverState) {
            setClockRunning(false);
            setGameOverState({
              result: "0-1",
              termination: "timeout",
              winnerLabel: "Black wins on time",
            });
            playChessSound("gameOver", preferences.soundEnabled);
            if (isOnlineSession && onlineGame) {
              const supabase = createClient();
              supabase?.rpc("finish_game", {
                p_game_id: onlineGame.id,
                p_result: "0-1",
                p_termination: "timeout",
                p_winner_id: onlineGame.black_id,
              });
            }
          }
          return next;
        });
      } else {
        setBlackMs((prev) => {
          const next = Math.max(0, prev - 100);
          if (next === 0 && !gameOverState) {
            setClockRunning(false);
            setGameOverState({
              result: "1-0",
              termination: "timeout",
              winnerLabel: "White wins on time",
            });
            playChessSound("gameOver", preferences.soundEnabled);
            if (isOnlineSession && onlineGame) {
              const supabase = createClient();
              supabase?.rpc("finish_game", {
                p_game_id: onlineGame.id,
                p_result: "1-0",
                p_termination: "timeout",
                p_winner_id: onlineGame.white_id,
              });
            }
          }
          return next;
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    clockRunning,
    gameOverState,
    isOnlineSession,
    onlineGame,
    timeControl.initialSec,
    moveHistory.length,
    preferences.soundEnabled,
  ]);

  // Execute AI move when it's computer's turn
  useEffect(() => {
    if (mode !== "computer" || isOnlineSession || gameOverState) return;
    const chess = chessRef.current;
    if (chess.isGameOver()) return;
    if (chess.turn() === playerColor) return;

    let cancelled = false;
    setAiThinking(true);

    stockfishEngine
      .getBestMove(chess.fen(), difficulty)
      .then((uci) => {
        if (cancelled || !uci) return;
        const from = uci.slice(0, 2) as Square;
        const to = uci.slice(2, 4) as Square;
        const promotion = (uci.length > 4 ? uci.slice(4, 5) : undefined) as PieceSymbol | undefined;

        const moved = chess.move({ from, to, promotion });
        if (!moved) return;

        // Add time increment to AI side
        if (timeControl.incrementSec > 0) {
          if (moved.color === "w") setWhiteMs((v) => v + timeControl.incrementSec * 1000);
          else setBlackMs((v) => v + timeControl.incrementSec * 1000);
        }

        setFen(chess.fen());
        setMoveHistory(chess.history());
        setLastMove({ from: moved.from, to: moved.to });

        const outcome = evaluateGameOutcome(chess);
        triggerMoveSound(
          moved.san,
          moved.flags.includes("k") || moved.flags.includes("q"),
          Boolean(moved.promotion),
          Boolean(moved.captured),
          outcome.isOver
        );

        if (outcome.isOver && outcome.termination) {
          setClockRunning(false);
          setGameOverState({
            result: outcome.result,
            termination: outcome.termination,
            winnerLabel:
              outcome.winnerColor === "w"
                ? "White Wins"
                : outcome.winnerColor === "b"
                  ? "Black Wins"
                  : "Draw",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setAiThinking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fen, mode, isOnlineSession, gameOverState, playerColor, difficulty, timeControl.incrementSec, triggerMoveSound]);

  // Handle user move on board
  const handleBoardMove = useCallback(
    async ({ from, to, promotion }: { from: Square; to: Square; promotion?: PieceSymbol }): Promise<boolean> => {
      if (gameOverState) return false;
      const chess = chessRef.current;

      // Online authorization check
      if (isOnlineSession && onlineGame) {
        if (onlineGame.status !== "active") return false;
        if (myOnlineColor !== chess.turn()) return false;
      } else if (mode === "computer" && chess.turn() !== playerColor) {
        return false;
      }

      let moved;
      try {
        moved = chess.move({ from, to, promotion });
      } catch {
        playChessSound("illegal", preferences.soundEnabled);
        return false;
      }
      if (!moved) return false;

      const nextFen = chess.fen();
      const nextHistory = chess.history();
      const nextPgn = chess.pgn();
      const incMs = isOnlineSession
        ? onlineGame!.time_control_increment_sec * 1000
        : timeControl.incrementSec * 1000;

      const updatedWhiteMs = moved.color === "w" ? whiteMs + incMs : whiteMs;
      const updatedBlackMs = moved.color === "b" ? blackMs + incMs : blackMs;

      if (incMs > 0) {
        setWhiteMs(updatedWhiteMs);
        setBlackMs(updatedBlackMs);
      }

      setFen(nextFen);
      setMoveHistory(nextHistory);
      setLastMove({ from: moved.from, to: moved.to });

      const outcome = evaluateGameOutcome(chess);
      triggerMoveSound(
        moved.san,
        moved.flags.includes("k") || moved.flags.includes("q"),
        Boolean(moved.promotion),
        Boolean(moved.captured),
        outcome.isOver
      );

      if (outcome.isOver && outcome.termination) {
        setClockRunning(false);
        setGameOverState({
          result: outcome.result,
          termination: outcome.termination,
          winnerLabel:
            outcome.winnerColor === "w"
              ? "White Wins"
              : outcome.winnerColor === "b"
                ? "Black Wins"
                : "Draw",
        });
      }

      // Sync move to Supabase for online multiplayer
      if (isOnlineSession && onlineGame) {
        const supabase = createClient();
        if (supabase) {
          const uci = `${moved.from}${moved.to}${moved.promotion ?? ""}`;
          const { error } = await supabase.rpc("submit_game_move", {
            p_game_id: onlineGame.id,
            p_san: moved.san,
            p_uci: uci,
            p_from: moved.from,
            p_to: moved.to,
            p_promotion: moved.promotion ?? null,
            p_fen_after: nextFen,
            p_pgn: nextPgn,
            p_turn: chess.turn(),
            p_white_time_ms: updatedWhiteMs,
            p_black_time_ms: updatedBlackMs,
          });
          if (error) {
            setMpError(error.message);
          } else if (outcome.isOver && outcome.termination) {
            const winnerId =
              outcome.winnerColor === "w"
                ? onlineGame.white_id
                : outcome.winnerColor === "b"
                  ? onlineGame.black_id
                  : null;
            await supabase.rpc("finish_game", {
              p_game_id: onlineGame.id,
              p_result: outcome.result,
              p_termination: outcome.termination,
              p_winner_id: winnerId,
            });
          }
        }
      }

      return true;
    },
    [
      gameOverState,
      isOnlineSession,
      onlineGame,
      myOnlineColor,
      mode,
      playerColor,
      preferences.soundEnabled,
      timeControl.incrementSec,
      whiteMs,
      blackMs,
      triggerMoveSound,
    ]
  );

  // Load an existing online game + moves and subscribe via Realtime
  const loadOnlineGame = useCallback(
    async (game: GameRecord) => {
      setOnlineGame(game);
      setSearchingMatch(false);
      setMpError(null);

      const supabase = createClient();
      const loadedChess = new Chess();

      if (supabase) {
        const { data: moveRows } = await supabase
          .from("moves")
          .select("*")
          .eq("game_id", game.id)
          .order("ply", { ascending: true });

        if (moveRows && moveRows.length > 0) {
          for (const m of moveRows as MoveRecord[]) {
            try {
              loadedChess.move({
                from: m.from_square as Square,
                to: m.to_square as Square,
                promotion: (m.promotion as PieceSymbol | undefined) ?? undefined,
              });
            } catch {
              // Fallback to FEN if needed
            }
          }
          const last = moveRows[moveRows.length - 1] as MoveRecord;
          setLastMove({ from: last.from_square, to: last.to_square });
        } else if (game.fen) {
          loadedChess.load(game.fen);
          setLastMove(null);
        }
      }

      chessRef.current = loadedChess;
      setFen(loadedChess.fen());
      setMoveHistory(loadedChess.history());
      setWhiteMs(game.white_time_ms);
      setBlackMs(game.black_time_ms);

      if (user && game.black_id === user.id) {
        setOrientation("b");
      } else {
        setOrientation("w");
      }

      if (game.status === "completed" && game.termination) {
        setGameOverState({
          result: game.result,
          termination: game.termination,
          winnerLabel:
            game.result === "1-0"
              ? `${game.white_username} Wins`
              : game.result === "0-1"
                ? `${game.black_username} Wins`
                : "Draw",
        });
      } else {
        setGameOverState(null);
      }
    },
    [user]
  );

  // Auto-join room from URL query `?room=CODE`
  useEffect(() => {
    if (!initialRoomParam || !user || !supabaseReady) return;
    const supabase = createClient();
    if (!supabase) return;

    supabase
      .rpc("join_game_by_code", { p_room_code: initialRoomParam })
      .then(({ data, error }) => {
        if (error) {
          setMpError(error.message);
        } else if (data) {
          loadOnlineGame(data as GameRecord);
        }
      });
  }, [initialRoomParam, user, supabaseReady, loadOnlineGame]);

  // Subscribe to Realtime updates on active online game + Presence
  useEffect(() => {
    if (!onlineGame) return;
    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`game:${onlineGame.id}`, {
        config: { presence: { key: user?.id || "spectator" } },
      })
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "games",
          filter: `id=eq.${onlineGame.id}`,
        },
        (payload) => {
          const updated = payload.new as GameRecord;
          setOnlineGame(updated);
          setWhiteMs(updated.white_time_ms);
          setBlackMs(updated.black_time_ms);

          if (updated.fen && updated.fen !== chessRef.current.fen()) {
            const nextChess = new Chess();
            if (updated.pgn) {
              try {
                nextChess.loadPgn(updated.pgn);
              } catch {
                nextChess.load(updated.fen);
              }
            } else {
              nextChess.load(updated.fen);
            }
            chessRef.current = nextChess;
            setFen(nextChess.fen());
            setMoveHistory(nextChess.history());
            const hist = nextChess.history({ verbose: true });
            const latest = hist[hist.length - 1];
            if (latest) {
              setLastMove({ from: latest.from, to: latest.to });
              triggerMoveSound(
                latest.san,
                latest.flags.includes("k") || latest.flags.includes("q"),
                Boolean(latest.promotion),
                Boolean(latest.captured),
                updated.status === "completed"
              );
            }
          }

          if (updated.status === "completed" && updated.termination) {
            setGameOverState({
              result: updated.result,
              termination: updated.termination,
              winnerLabel:
                updated.result === "1-0"
                  ? `${updated.white_username} Wins`
                  : updated.result === "0-1"
                    ? `${updated.black_username} Wins`
                    : "Draw",
            });
          }
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const keys = Object.keys(state);
        const oppId = user?.id === onlineGame.white_id ? onlineGame.black_id : onlineGame.white_id;
        setOpponentOnline(Boolean(oppId && keys.includes(oppId)));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && user) {
          await channel.track({ user_id: user.id, online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [onlineGame?.id, user, triggerMoveSound]);

  // Matchmaking subscription while searching
  useEffect(() => {
    if (!searchingMatch || !user) return;
    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`matchmaking:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matchmaking_queue",
          filter: `user_id=eq.${user.id}`,
        },
        async (payload) => {
          const row = payload.new as { status?: string; matched_game_id?: string };
          if (row?.status === "matched" && row.matched_game_id) {
            const { data: g } = await supabase
              .from("games")
              .select("*")
              .eq("id", row.matched_game_id)
              .single();
            if (g) {
              loadOnlineGame(g as GameRecord);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [searchingMatch, user, loadOnlineGame]);

  // Online Actions
  const handleCreatePrivateRoom = async () => {
    setMpError(null);
    const supabase = createClient();
    if (!supabase || !user) {
      setMpError("Please sign in to create a multiplayer room.");
      return;
    }
    setMpBusy(true);
    const { data, error } = await supabase.rpc("create_private_game", {
      p_time_initial: timeControl.initialSec || 600,
      p_time_increment: timeControl.incrementSec,
      p_color: colorChoice,
      p_is_rated: true,
    });
    setMpBusy(false);
    if (error) {
      setMpError(error.message);
      return;
    }
    if (data) {
      loadOnlineGame(data as GameRecord);
    }
  };

  const handleJoinPrivateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setMpError(null);
    if (!joinCode.trim()) {
      setMpError("Enter a valid 6-character room code.");
      return;
    }
    const supabase = createClient();
    if (!supabase || !user) {
      setMpError("Please sign in to join a multiplayer room.");
      return;
    }
    setMpBusy(true);
    const { data, error } = await supabase.rpc("join_game_by_code", {
      p_room_code: joinCode.trim().toUpperCase(),
    });
    setMpBusy(false);
    if (error) {
      setMpError(error.message);
      return;
    }
    if (data) {
      loadOnlineGame(data as GameRecord);
    }
  };

  const handleFindMatch = async () => {
    setMpError(null);
    const supabase = createClient();
    if (!supabase || !user) {
      setMpError("Please sign in to enter ranked matchmaking.");
      return;
    }
    setMpBusy(true);
    const { data, error } = await supabase.rpc("find_or_queue_match", {
      p_time_initial: timeControl.initialSec || 600,
      p_time_increment: timeControl.incrementSec,
    });
    setMpBusy(false);
    if (error) {
      setMpError(error.message);
      return;
    }
    const res = data as { matched: boolean; game?: GameRecord };
    if (res?.matched && res.game) {
      loadOnlineGame(res.game);
    } else {
      setSearchingMatch(true);
    }
  };

  const handleCancelMatchmaking = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.rpc("cancel_matchmaking");
    }
    setSearchingMatch(false);
  };

  const handleUndo = () => {
    if (isOnlineSession || gameOverState) return;
    const chess = chessRef.current;
    if (mode === "computer") {
      // Undo both AI reply and player's last move
      if (chess.history().length >= 2) {
        chess.undo();
        chess.undo();
      } else if (chess.history().length === 1 && playerColor === "w") {
        chess.undo();
      }
    } else {
      chess.undo();
    }
    setFen(chess.fen());
    setMoveHistory(chess.history());
    const hist = chess.history({ verbose: true });
    const latest = hist[hist.length - 1];
    setLastMove(latest ? { from: latest.from, to: latest.to } : null);
  };

  const handleResign = async () => {
    if (gameOverState) return;
    if (isOnlineSession && onlineGame && myOnlineColor) {
      const supabase = createClient();
      const result: GameResult = myOnlineColor === "w" ? "0-1" : "1-0";
      const winnerId = myOnlineColor === "w" ? onlineGame.black_id : onlineGame.white_id;
      await supabase?.rpc("finish_game", {
        p_game_id: onlineGame.id,
        p_result: result,
        p_termination: "resignation",
        p_winner_id: winnerId,
      });
    } else {
      const turn = chessRef.current.turn();
      const loser = mode === "computer" ? playerColor : turn;
      const result: GameResult = loser === "w" ? "0-1" : "1-0";
      setClockRunning(false);
      setGameOverState({
        result,
        termination: "resignation",
        winnerLabel: loser === "w" ? "Black Wins by Resignation" : "White Wins by Resignation",
      });
      playChessSound("gameOver", preferences.soundEnabled);
    }
  };

  const handleOfferDraw = async () => {
    if (!isOnlineSession || !onlineGame || !user) return;
    const supabase = createClient();
    await supabase?.from("games").update({ draw_offer_by: user.id }).eq("id", onlineGame.id);
  };

  const handleRespondDraw = async (accept: boolean) => {
    if (!isOnlineSession || !onlineGame) return;
    const supabase = createClient();
    if (!supabase) return;
    if (accept) {
      await supabase.rpc("finish_game", {
        p_game_id: onlineGame.id,
        p_result: "1/2-1/2",
        p_termination: "draw_agreement",
        p_winner_id: null,
      });
    } else {
      await supabase.from("games").update({ draw_offer_by: null }).eq("id", onlineGame.id);
    }
  };

  const captured = useMemo(() => getCapturedPieces(chessRef.current), [fen]);
  const movePairs = useMemo(() => groupMovesIntoPairs(moveHistory), [moveHistory]);
  const currentTurn = chessRef.current.turn();
  const inCheck = chessRef.current.inCheck();

  const topColor: "w" | "b" = orientation === "w" ? "b" : "w";
  const bottomColor: "w" | "b" = orientation;

  const getPlayerLabel = (c: "w" | "b") => {
    if (isOnlineSession && onlineGame) {
      return c === "w" ? onlineGame.white_username : onlineGame.black_username;
    }
    if (mode === "computer") {
      return c === playerColor ? profile?.username || "You" : `TemurLang AI (${difficulty})`;
    }
    return c === "w" ? "White Player" : "Black Player";
  };

  const renderCapturedRow = (c: "w" | "b") => {
    // Captured pieces are the opposite color pieces taken by `c`
    const list = c === "w" ? captured.capturedByWhite : captured.capturedByBlack;
    const diff = c === "w" ? captured.materialDiffWhite : -captured.materialDiffWhite;
    return (
      <div className="flex items-center gap-0.5 min-h-[20px]">
        {list.map((p, idx) => (
          <span key={`${p}-${idx}`} className="h-4 w-4 inline-block">
            <ChessPieceSvg type={p} color={c === "w" ? "b" : "w"} theme={pieceTheme} />
          </span>
        ))}
        {diff > 0 && <span className="ml-1 text-xs font-mono text-[#D4AF37]">+{diff}</span>}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 py-6">
      {/* Mode Selector Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto">
          {(
            [
              { id: "computer", label: t("play.mode.computer"), icon: Bot },
              { id: "local", label: t("play.mode.local"), icon: Users },
              { id: "online", label: t("play.mode.online"), icon: Swords },
              { id: "private", label: t("play.mode.private"), icon: KeyRound },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeChange(item.id)}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? "gold-btn shadow-gold-sm"
                    : "luxury-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled(!preferences.soundEnabled)}
            className="luxury-card flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[#D4AF37]"
            title="Toggle Sound"
            aria-label="Toggle Sound"
          >
            {preferences.soundEnabled ? <Volume2 className="h-4 w-4 text-[#D4AF37]" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setOrientation((o) => (o === "w" ? "b" : "w"))}
            className="luxury-card flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold hover:border-[#D4AF37]/50"
          >
            <RotateCw className="h-4 w-4 text-[#D4AF37]" />
            <span className="hidden sm:inline">{t("play.flip")}</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center: Player Bars + Chessboard */}
        <div className="lg:col-span-7 xl:col-span-7 space-y-3">
          {/* Top Player Card */}
          <div className="luxury-card mx-auto max-w-[560px] rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`h-3 w-3 rounded-full shrink-0 ${
                  topColor === "w" ? "bg-[#FAF5E8] border border-[#D4AF37]" : "bg-[#181820] border border-[#D4AF37]"
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate">{getPlayerLabel(topColor)}</span>
                  {isOnlineSession && (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] ${
                        opponentOnline ? "text-emerald-400" : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {opponentOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                    </span>
                  )}
                </div>
                {renderCapturedRow(topColor)}
              </div>
            </div>

            {(isOnlineSession ? onlineGame!.time_control_initial_sec : timeControl.initialSec) > 0 && (
              <div
                className={`font-mono text-base sm:text-lg font-bold px-3 py-1 rounded-lg border ${
                  currentTurn === topColor && !gameOverState
                    ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3D37A]"
                    : "border-[var(--border-subtle)] bg-black/20 text-[var(--text-secondary)]"
                }`}
              >
                {formatClockMs(topColor === "w" ? whiteMs : blackMs)}
              </div>
            )}
          </div>

          {/* Interactive Board */}
          <div className="relative">
            <ChessBoard
              fen={fen}
              orientation={orientation}
              interactive={!gameOverState && (!isOnlineSession || onlineGame?.status === "active")}
              allowedColor={
                isOnlineSession ? myOnlineColor ?? "w" : mode === "computer" ? playerColor : "both"
              }
              lastMove={lastMove}
              boardThemeId={preferences.boardTheme}
              pieceThemeId={preferences.pieceTheme}
              onMove={handleBoardMove}
            />

            {/* Game Over Overlay */}
            {gameOverState && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm rounded-xl p-4">
                <div className="luxury-card max-w-sm w-full rounded-2xl p-6 text-center border border-[#D4AF37]/50 shadow-gold animate-fade-in">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[#D4AF37]">
                    <Swords className="h-6 w-6" />
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#F3D37A]">
                    {gameOverState.winnerLabel}
                  </h2>
                  <p className="mt-1 text-xs uppercase tracking-widest text-[var(--text-secondary)]">
                    {gameOverState.result} • {gameOverState.termination.replace("_", " ")}
                  </p>
                  <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
                    {!isOnlineSession ? (
                      <button
                        type="button"
                        onClick={() => startOfflineGame()}
                        className="gold-btn rounded-xl px-5 py-2.5 text-sm"
                      >
                        Play Again
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setOnlineGame(null);
                          setGameOverState(null);
                        }}
                        className="gold-btn rounded-xl px-5 py-2.5 text-sm"
                      >
                        New Online Match
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setGameOverState(null)}
                      className="gold-outline-btn rounded-xl px-4 py-2.5 text-sm"
                    >
                      Inspect Board
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Player Card */}
          <div className="luxury-card mx-auto max-w-[560px] rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`h-3 w-3 rounded-full shrink-0 ${
                  bottomColor === "w" ? "bg-[#FAF5E8] border border-[#D4AF37]" : "bg-[#181820] border border-[#D4AF37]"
                }`}
              />
              <div className="min-w-0">
                <span className="font-semibold text-sm truncate block">{getPlayerLabel(bottomColor)}</span>
                {renderCapturedRow(bottomColor)}
              </div>
            </div>

            {(isOnlineSession ? onlineGame!.time_control_initial_sec : timeControl.initialSec) > 0 && (
              <div
                className={`font-mono text-base sm:text-lg font-bold px-3 py-1 rounded-lg border ${
                  currentTurn === bottomColor && !gameOverState
                    ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3D37A]"
                    : "border-[var(--border-subtle)] bg-black/20 text-[var(--text-secondary)]"
                }`}
              >
                {formatClockMs(bottomColor === "w" ? whiteMs : blackMs)}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Controls, Multiplayer Lobby & Move History */}
        <div className="lg:col-span-5 xl:col-span-5 space-y-4">
          {/* Status Banner */}
          <div className="luxury-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">Match Status</p>
              <p className="font-display text-base font-bold text-[#F3D37A]">
                {aiThinking
                  ? t("play.status.thinking")
                  : gameOverState
                    ? `${gameOverState.winnerLabel} (${gameOverState.result})`
                    : isOnlineSession && onlineGame?.status === "waiting"
                      ? `Waiting for opponent • Room ${onlineGame.room_code}`
                      : inCheck
                        ? `${currentTurn === "w" ? "White" : "Black"} — ${t("play.status.check")}`
                        : `${currentTurn === "w" ? "White" : "Black"} to move`}
              </p>
            </div>
            {aiThinking && <Cpu className="h-5 w-5 animate-pulse text-[#D4AF37]" />}
          </div>

          {/* Draw Offer Banner (Online) */}
          {isOnlineSession && onlineGame?.draw_offer_by && onlineGame.draw_offer_by !== user?.id && onlineGame.status === "active" && (
            <div className="luxury-card rounded-xl border border-[#D4AF37]/50 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F3D37A]">Opponent offered a draw</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRespondDraw(true)}
                  className="gold-btn rounded-lg px-3 py-1 text-xs"
                >
                  {t("play.acceptDraw")}
                </button>
                <button
                  type="button"
                  onClick={() => handleRespondDraw(false)}
                  className="gold-outline-btn rounded-lg px-3 py-1 text-xs"
                >
                  {t("play.declineDraw")}
                </button>
              </div>
            </div>
          )}

          {/* Mode Configuration Panel */}
          {(mode === "computer" || mode === "local") && (
            <div className="luxury-card rounded-2xl p-5 space-y-4">
              {mode === "computer" && (
                <>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#D4AF37] mb-2">
                      Stockfish AI Strength
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(AI_DIFFICULTIES) as AIDifficulty[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setDifficulty(lvl)}
                          className={`rounded-xl px-3 py-2 text-xs font-semibold border transition-all ${
                            difficulty === lvl
                              ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3D37A]"
                              : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {t(AI_DIFFICULTIES[lvl].labelKey)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#D4AF37] mb-2">
                      Side
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["white", "random", "black"] as ColorChoice[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColorChoice(c)}
                          className={`rounded-xl px-3 py-2 text-xs font-semibold border capitalize ${
                            colorChoice === c
                              ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3D37A]"
                              : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {t(`play.color.${c}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#D4AF37] mb-2">
                  Time Control
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TIME_CONTROLS.map((tc) => (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() => setTimeControl(tc)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                        timeControl.id === tc.id
                          ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3D37A]"
                          : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {tc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => startOfflineGame()}
                  className="gold-btn flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>{t("play.newGame")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={moveHistory.length === 0 || Boolean(gameOverState)}
                  className="gold-outline-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm disabled:opacity-40"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t("play.undo")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResign}
                  disabled={Boolean(gameOverState)}
                  className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-sm font-semibold text-red-400 hover:bg-red-500/20 disabled:opacity-40"
                >
                  <Flag className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Online Matchmaking / Private Room Lobby */}
          {(mode === "online" || mode === "private") && (
            <div className="luxury-card rounded-2xl p-5 space-y-4">
              {!supabaseReady ? (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200 leading-relaxed">
                  Online multiplayer requires Supabase configuration. Add{" "}
                  <code className="font-mono text-[#F3D37A]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="font-mono text-[#F3D37A]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
                  <code className="font-mono">.env.local</code> and run the SQL migration.
                </div>
              ) : !user ? (
                <div className="text-center space-y-3 py-2">
                  <p className="text-sm text-[var(--text-secondary)]">
                    Sign in to play real-time rated matches or create private rooms.
                  </p>
                  <div className="flex justify-center gap-2">
                    <Link href="/auth/login" className="gold-btn rounded-xl px-5 py-2 text-sm">
                      {t("nav.login")}
                    </Link>
                    <Link href="/auth/register" className="gold-outline-btn rounded-xl px-5 py-2 text-sm">
                      {t("nav.register")}
                    </Link>
                  </div>
                </div>
              ) : onlineGame ? (
                <div className="space-y-3">
                  {onlineGame.room_code && (
                    <div className="flex items-center justify-between rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3.5 py-2.5">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] block">
                          Private Room Code
                        </span>
                        <span className="font-mono text-lg font-bold tracking-[0.2em] text-[#F3D37A]">
                          {onlineGame.room_code}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/play?room=${onlineGame.room_code}`;
                          navigator.clipboard?.writeText(shareUrl);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 2000);
                        }}
                        className="gold-outline-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedCode ? "Copied Link" : "Share Link"}</span>
                      </button>
                    </div>
                  )}

                  {onlineGame.status === "active" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleOfferDraw}
                        className="gold-outline-btn flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                      >
                        <Handshake className="h-4 w-4" />
                        <span>{t("play.offerDraw")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResign}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/20"
                      >
                        <Flag className="h-4 w-4" />
                        <span>{t("play.resign")}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#D4AF37] mb-2">
                      Time Control
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {TIME_CONTROLS.filter((tc) => tc.initialSec > 0).map((tc) => (
                        <button
                          key={tc.id}
                          type="button"
                          onClick={() => setTimeControl(tc)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border ${
                            timeControl.id === tc.id
                              ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3D37A]"
                              : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {tc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {mode === "online" ? (
                    searchingMatch ? (
                      <div className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-4 text-center space-y-3">
                        <Loader2 className="h-6 w-6 animate-spin text-[#D4AF37] mx-auto" />
                        <p className="text-sm font-semibold text-[#F3D37A]">{t("play.matchmaking.searching")}</p>
                        <button
                          type="button"
                          onClick={handleCancelMatchmaking}
                          className="gold-outline-btn rounded-xl px-4 py-2 text-xs font-semibold"
                        >
                          {t("play.matchmaking.cancel")}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={mpBusy}
                        onClick={handleFindMatch}
                        className="gold-btn w-full rounded-xl px-4 py-3 text-sm inline-flex items-center justify-center gap-2"
                      >
                        {mpBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{t("play.matchmaking.find")}</span>
                      </button>
                    )
                  ) : (
                    <div className="space-y-3">
                      <button
                        type="button"
                        disabled={mpBusy}
                        onClick={handleCreatePrivateRoom}
                        className="gold-btn w-full rounded-xl px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2"
                      >
                        {mpBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{t("play.room.create")}</span>
                      </button>

                      <form onSubmit={handleJoinPrivateRoom} className="flex gap-2">
                        <input
                          type="text"
                          maxLength={8}
                          value={joinCode}
                          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                          placeholder={t("play.room.codePlaceholder")}
                          className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm font-mono uppercase tracking-widest focus:border-[#D4AF37] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={mpBusy}
                          className="gold-outline-btn rounded-xl px-4 py-2 text-sm font-semibold"
                        >
                          {t("play.room.join")}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {mpError && (
                <p className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                  {mpError}
                </p>
              )}
            </div>
          )}

          {/* Move History & Notation */}
          <div className="luxury-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                {t("play.moves")}
              </h3>
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                {moveHistory.length} ply
              </span>
            </div>

            {movePairs.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                Make the opening move on the board.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto pr-1 space-y-1 font-mono text-xs">
                {movePairs.map((pair) => (
                  <div
                    key={pair.moveNumber}
                    className="grid grid-cols-[36px_1fr_1fr] items-center rounded-lg px-2 py-1 odd:bg-white/[0.02]"
                  >
                    <span className="text-[var(--text-secondary)]">{pair.moveNumber}.</span>
                    <span className="font-semibold text-[var(--text-primary)]">{pair.white}</span>
                    <span className="font-semibold text-[var(--text-primary)]">{pair.black ?? ""}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
