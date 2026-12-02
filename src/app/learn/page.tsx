"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { Award, BookOpen, CheckCircle2, Flame, Lightbulb, RotateCcw, Sparkles, Swords } from "lucide-react";
import { ChessBoard } from "@/components/chess/ChessBoard";
import { useApp } from "@/components/providers/AppProvider";
import { ACADEMY_ITEMS, getDailyChallenge, type AcademyCategory, type AcademyItem, type AcademyLevel } from "@/lib/academy/curriculum";
import { playChessSound } from "@/lib/chess/sound";

const PROGRESS_KEY = "temurlang_academy_completed_v1";

export default function LearnPage() {
  const { preferences, t } = useApp();
  const [activeTab, setActiveTab] = useState<"all" | AcademyCategory | "daily">("all");
  const [levelFilter, setLevelFilter] = useState<"all" | AcademyLevel>("all");
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<AcademyItem>(ACADEMY_ITEMS[0]);
  const [fen, setFen] = useState<string>(ACADEMY_ITEMS[0].fen);
  const [stepIndex, setStepIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const dailyItem = useMemo(() => getDailyChallenge(), []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROGRESS_KEY);
      if (saved) setCompletedIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const filteredItems = useMemo(() => {
    if (activeTab === "daily") return [dailyItem];
    return ACADEMY_ITEMS.filter((item) => {
      if (activeTab !== "all" && item.category !== activeTab) return false;
      if (levelFilter !== "all" && item.level !== levelFilter) return false;
      return true;
    });
  }, [activeTab, levelFilter, dailyItem]);

  const selectLesson = (item: AcademyItem) => {
    setSelectedItem(item);
    setFen(item.fen);
    setStepIndex(0);
    setShowHint(false);
    setFeedback(null);
  };

  useEffect(() => {
    if (activeTab === "daily") {
      selectLesson(dailyItem);
    }
  }, [activeTab, dailyItem]);

  const markComplete = (id: string) => {
    setCompletedIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleAcademyMove = ({ from, to, promotion }: { from: Square; to: Square; promotion?: PieceSymbol }) => {
    const chess = new Chess(fen);
    const expectedUci = selectedItem.solutionUci[stepIndex];
    const playedUci = `${from}${to}${promotion ?? ""}`;

    let moveResult;
    try {
      moveResult = chess.move({ from, to, promotion });
    } catch {
      playChessSound("illegal", preferences.soundEnabled);
      return false;
    }
    if (!moveResult) return false;

    if (expectedUci && playedUci !== expectedUci) {
      playChessSound("illegal", preferences.soundEnabled);
      setFeedback({
        type: "error",
        text: `Not quite! "${moveResult.san}" is legal, but look for a stronger tactical/strategic move.`,
      });
      return false;
    }

    setFen(chess.fen());
    playChessSound(moveResult.captured ? "capture" : "move", preferences.soundEnabled);

    const nextStep = stepIndex + 1;
    if (nextStep >= selectedItem.solutionUci.length) {
      markComplete(selectedItem.id);
      playChessSound("gameOver", preferences.soundEnabled);
      setFeedback({
        type: "success",
        text: "Excellent! Exercise solved and recorded in your Academy progress.",
      });
    } else {
      setStepIndex(nextStep);
      setFeedback({ type: "success", text: `Good move (${moveResult.san})! Continue the sequence.` });
    }
    return true;
  };

  const progressPct = Math.round((completedIds.length / ACADEMY_ITEMS.length) * 100);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header & Progress */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3D37A]">{t("learn.title")}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("learn.subtitle")}</p>
        </div>

        <div className="luxury-card rounded-2xl px-5 py-3 min-w-[240px]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[#D4AF37]">{t("learn.progress")}</span>
            <span className="font-mono font-bold">
              {completedIds.length} / {ACADEMY_ITEMS.length} ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gold-gradient transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category & Level Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: "All", icon: BookOpen },
              { id: "lesson", label: t("learn.tab.lessons"), icon: Award },
              { id: "opening", label: t("learn.tab.openings"), icon: Swords },
              { id: "puzzle", label: t("learn.tab.puzzles"), icon: Flame },
              { id: "daily", label: t("learn.tab.daily"), icon: Sparkles },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  activeTab === tab.id ? "gold-btn" : "luxury-card text-[var(--text-secondary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab !== "daily" && (
          <div className="flex items-center gap-1.5">
            {(["all", "beginner", "intermediate", "advanced"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize border ${
                  levelFilter === lvl
                    ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3D37A]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {lvl === "all" ? "All Levels" : t(`learn.level.${lvl}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
          {filteredItems.map((item) => {
            const isSelected = selectedItem.id === item.id;
            const isDone = completedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectLesson(item)}
                className={`w-full text-left rounded-2xl p-4 transition-all border ${
                  isSelected
                    ? "border-[#D4AF37] bg-[#D4AF37]/10 shadow-gold-sm"
                    : "luxury-card hover:border-[#D4AF37]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                    {item.category} • {item.level}
                  </span>
                  {isDone && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t("learn.completed")}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.summary}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="luxury-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  {selectedItem.category} • {selectedItem.level}
                </span>
                <h2 className="font-display text-xl font-bold text-[#F3D37A]">
                  {selectedItem.title}
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="gold-outline-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{t("learn.hint")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectLesson(selectedItem)}
                  className="luxury-card inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold hover:border-[#D4AF37]/50"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>{t("learn.resetStep")}</span>
                </button>
              </div>
            </div>

            <p className="text-sm text-[var(--text-primary)]">{selectedItem.instruction}</p>

            {showHint && (
              <div className="rounded-xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 p-3 text-xs text-[#F3D37A]">
                Hint: {selectedItem.hint}
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl border p-3 text-xs font-medium ${
                  feedback.type === "success"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/40 bg-red-500/10 text-red-300"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>

          <ChessBoard
            fen={fen}
            orientation={selectedItem.orientation}
            allowedColor={selectedItem.orientation}
            boardThemeId={preferences.boardTheme}
            pieceThemeId={preferences.pieceTheme}
            onMove={handleAcademyMove}
          />
        </div>
      </div>
    </div>
  );
}
