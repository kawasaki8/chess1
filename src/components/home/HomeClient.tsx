"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Crown,
  Flame,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { TemurLangLogo } from "@/components/brand/TemurLangLogo";
import { useApp } from "@/components/providers/AppProvider";
import type { GameRecord, PlatformStats, Tournament } from "@/types/database";

interface HomeClientProps {
  stats: PlatformStats | null;
  featuredTournaments: Tournament[];
  recentGames: GameRecord[];
  supabaseConfigured: boolean;
}

export function HomeClient({
  stats,
  featuredTournaments,
  recentGames,
  supabaseConfigured,
}: HomeClientProps) {
  const { t } = useApp();

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-obsidian-radial pt-12 pb-16 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center space-y-6 animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#F3D37A]">
              <Crown className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>{t("home.hero.badge")}</span>
            </div>

            <div className="flex justify-center pt-2">
              <TemurLangLogo size={88} />
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-[0.12em] bg-gradient-to-r from-[#FFF3C4] via-[#D4AF37] to-[#B59024] bg-clip-text text-transparent">
              {t("home.hero.title")}
            </h1>

            <p className="font-display text-lg sm:text-2xl tracking-[0.22em] text-[#F3D37A]/90 uppercase">
              {t("brand.tagline")}
            </p>

            <p className="mx-auto max-w-2xl text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {t("home.hero.subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
              <Link
                href="/play"
                className="gold-btn w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl px-8 py-3.5 text-base shadow-gold"
              >
                <Swords className="h-5 w-5" />
                <span>{t("home.hero.playBtn")}</span>
              </Link>
              <Link
                href="/learn"
                className="gold-outline-btn w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl px-8 py-3.5 text-base font-semibold"
              >
                <BookOpen className="h-5 w-5" />
                <span>{t("home.hero.learnBtn")}</span>
              </Link>
            </div>
          </div>

          {!supabaseConfigured && (
            <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-4 py-3 text-center text-xs text-[#F3D37A]">
              {t("home.configNotice")}
            </div>
          )}

          {/* Core Arena Modes */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                href: "/play",
                icon: Bot,
                title: "Stockfish 16 AI",
                desc: "4 grandmaster-calibrated levels from Beginner to Expert.",
              },
              {
                href: "/play",
                icon: Users,
                title: "Real-Time Multiplayer",
                desc: "Instant Elo matchmaking & private 6-digit invite rooms.",
              },
              {
                href: "/learn",
                icon: Flame,
                title: "Chess Academy",
                desc: "Interactive lessons, openings, puzzles, and daily challenges.",
              },
              {
                href: "/tournaments",
                icon: Trophy,
                title: "Royal Tournaments",
                desc: "Swiss & Arena championships with live standings.",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="luxury-card group rounded-2xl p-5 transition-all hover:border-[#D4AF37]/50 hover:-translate-y-0.5"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37] group-hover:bg-[#D4AF37] group-hover:text-[#0B0B0F] transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {card.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Statistics */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#F3D37A]">
            {t("home.stats.title")}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>{supabaseConfigured ? "Live Supabase Telemetry" : "Awaiting Database Connection"}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t("home.stats.players"), value: stats ? stats.total_players : "—" },
            { label: t("home.stats.games"), value: stats ? stats.total_games : "—" },
            { label: t("home.stats.active"), value: stats ? stats.active_games : "—" },
            { label: t("home.stats.tournaments"), value: stats ? stats.active_tournaments : "—" },
          ].map((stat) => (
            <div key={stat.label} className="luxury-card rounded-2xl p-5 text-center">
              <div className="font-display text-3xl font-extrabold text-[#D4AF37]">
                {stat.value}
              </div>
              <div className="mt-1 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Tournaments + Recent Games */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Featured Tournaments */}
        <div className="luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#D4AF37]" />
              <h2 className="font-display text-lg font-bold text-[#F3D37A]">
                {t("home.tournaments.title")}
              </h2>
            </div>
            <Link
              href="/tournaments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37] hover:underline"
            >
              <span>{t("home.tournaments.viewAll")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {featuredTournaments.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-[var(--text-secondary)]">
                No active or upcoming tournaments published yet.
              </p>
              <Link href="/tournaments" className="gold-outline-btn inline-block rounded-xl px-4 py-2 text-xs font-semibold">
                Browse Tournaments
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {featuredTournaments.map((tourney) => (
                <Link
                  key={tourney.id}
                  href={`/tournaments/${tourney.id}`}
                  className="block rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] p-4 hover:border-[#D4AF37]/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[var(--text-primary)]">
                      {tourney.title}
                    </span>
                    <span className="rounded-full bg-[#D4AF37]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#D4AF37]">
                      {tourney.format} • {tourney.time_control}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-1">
                    {tourney.prize_pool} • Starts {new Date(tourney.starts_at).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Completed Games */}
        <div className="luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-[#D4AF37]" />
              <h2 className="font-display text-lg font-bold text-[#F3D37A]">
                {t("home.recent.title")}
              </h2>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37] hover:underline"
            >
              <span>{t("nav.leaderboard")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentGames.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-[var(--text-secondary)]">{t("home.recent.empty")}</p>
              <Link href="/play" className="gold-btn inline-block rounded-xl px-4 py-2 text-xs">
                {t("home.hero.playBtn")}
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentGames.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)] truncate">
                      {g.white_username} vs {g.black_username}
                    </p>
                    <p className="text-[var(--text-secondary)] capitalize">
                      {g.mode} • {g.termination?.replace("_", " ") ?? "completed"}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#F3D37A] shrink-0 ml-3">
                    {g.result}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
