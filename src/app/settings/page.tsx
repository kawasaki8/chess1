"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Globe, Loader2, Moon, Palette, Save, Sun, Volume2, VolumeX } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ChessPieceSvg } from "@/components/chess/ChessPieces";
import { BOARD_THEMES, PIECE_THEMES } from "@/types/chess";
import type { BoardThemeId, LanguageCode, PieceThemeId } from "@/types/database";

export default function SettingsPage() {
  const {
    user,
    preferences,
    setLanguage,
    setTheme,
    setBoardTheme,
    setPieceTheme,
    setSoundEnabled,
    savePreferencesToProfile,
    signOut,
    t,
  } = useApp();

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice(null);
    setErrorMsg(null);
    const res = await savePreferencesToProfile();
    setSaving(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setSavedNotice(t("settings.saved"));
      setTimeout(() => setSavedNotice(null), 3000);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3D37A]">{t("settings.title")}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Customize language, visual theme, chessboard, pieces, and sound.
          </p>
        </div>
      </div>

      {/* Language & Interface Theme */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Globe className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">{t("settings.language")}</h2>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { code: "uz", label: "O'zbekcha" },
                { code: "en", label: "English" },
                { code: "ru", label: "Русский" },
              ] as Array<{ code: LanguageCode; label: string }>
            ).map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`rounded-xl px-3 py-3 text-xs font-bold border transition-all ${
                  preferences.language === lang.code
                    ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F3D37A]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <div className="luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Palette className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">{t("settings.theme")}</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold border transition-all ${
                preferences.theme === "dark"
                  ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#F3D37A]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>Obsidian Dark</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold border transition-all ${
                preferences.theme === "light"
                  ? "border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <Sun className="h-4 w-4" />
              <span>Ivory Light</span>
            </button>
          </div>
        </div>
      </div>

      {/* Chessboard Themes */}
      <div className="luxury-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#F3D37A]">{t("settings.boardTheme")}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
            const theme = BOARD_THEMES[id];
            const active = preferences.boardTheme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setBoardTheme(id)}
                className={`rounded-xl p-3 border text-left transition-all ${
                  active ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-[var(--border-subtle)]"
                }`}
              >
                <div className="grid grid-cols-4 grid-rows-2 aspect-[2/1] w-full overflow-hidden rounded-lg mb-2 border border-black/20">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                    const row = Math.floor(i / 4);
                    const col = i % 4;
                    const isLight = (row + col) % 2 === 0;
                    return (
                      <div
                        key={i}
                        style={{ backgroundColor: isLight ? theme.lightSquare : theme.darkSquare }}
                      />
                    );
                  })}
                </div>
                <span className="text-xs font-semibold block truncate">{theme.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Piece Themes */}
      <div className="luxury-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#F3D37A]">{t("settings.pieceTheme")}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(Object.keys(PIECE_THEMES) as PieceThemeId[]).map((id) => {
            const theme = PIECE_THEMES[id];
            const active = preferences.pieceTheme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPieceTheme(id)}
                className={`rounded-xl p-4 border flex items-center justify-between transition-all ${
                  active ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-[var(--border-subtle)]"
                }`}
              >
                <span className="text-xs font-semibold">{theme.name}</span>
                <div className="flex items-center gap-1 h-9">
                  <ChessPieceSvg type="k" color="w" theme={theme} className="h-8 w-8" />
                  <ChessPieceSvg type="q" color="b" theme={theme} className="h-8 w-8" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sound & Account */}
      <div className="luxury-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {preferences.soundEnabled ? (
            <Volume2 className="h-5 w-5 text-[#D4AF37]" />
          ) : (
            <VolumeX className="h-5 w-5 text-[var(--text-secondary)]" />
          )}
          <div>
            <div className="text-sm font-bold">{t("settings.sound")}</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Audio feedback for moves, captures, checks, and game over.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSoundEnabled(!preferences.soundEnabled)}
          className={`rounded-xl px-5 py-2 text-xs font-bold ${
            preferences.soundEnabled ? "gold-btn" : "gold-outline-btn"
          }`}
        >
          {preferences.soundEnabled ? "Enabled" : "Muted"}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="gold-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{t("settings.save")}</span>
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {savedNotice}
            </span>
          )}
          {errorMsg && <span className="text-xs text-red-400">{errorMsg}</span>}
        </div>

        <div className="flex items-center gap-3 text-xs">
          {user ? (
            <>
              <Link href="/profile" className="text-[#D4AF37] hover:underline font-semibold">
                Account Profile
              </Link>
              <button
                type="button"
                onClick={() => signOut()}
                className="rounded-lg border border-red-500/35 px-3 py-1.5 text-red-400 hover:bg-red-500/10"
              >
                {t("nav.logout")}
              </button>
            </>
          ) : (
            <Link href="/auth/login" className="text-[#D4AF37] hover:underline font-semibold">
              Sign in to sync preferences across devices
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
