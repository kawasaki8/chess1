"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Crown, Loader2, Search, Trophy } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

type RankingFilter = "all" | "masters" | "rising" | "active";

export default function LeaderboardPage() {
  const { supabaseReady, t } = useApp();
  const [players, setPlayers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RankingFilter>("all");

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    supabase
      .from("profiles")
      .select("*")
      .eq("is_banned", false)
      .order("rating", { ascending: false })
      .limit(100)
      .then(({ data, error: fetchError }) => {
        setLoading(false);
        if (fetchError) {
          setError(fetchError.message);
          return;
        }
        setPlayers((data as Profile[]) || []);
      });
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players.filter((p) => {
      if (q && !p.username.toLowerCase().includes(q) && !(p.display_name || "").toLowerCase().includes(q)) {
        return false;
      }
      if (filter === "masters" && p.rating < 1600) return false;
      if (filter === "rising" && p.rating >= 1600) return false;
      if (filter === "active" && p.games_played === 0) return false;
      return true;
    });
  }, [players, search, filter]);

  const topThree = filtered.slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3D37A]">{t("leaderboard.title")}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("leaderboard.subtitle")}</p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("leaderboard.search")}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-10 pr-4 py-2.5 text-sm focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "all", label: "All Rankings" },
            { id: "masters", label: "1600+ Masters" },
            { id: "rising", label: "Under 1600" },
            { id: "active", label: "Active Players" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              filter === item.id ? "gold-btn" : "luxury-card text-[var(--text-secondary)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {!supabaseReady ? (
        <div className="luxury-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
          Connect Supabase in <code className="font-mono text-[#F3D37A]">.env.local</code> to load live global rankings.
        </div>
      ) : loading ? (
        <div className="luxury-card rounded-2xl p-12 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37] mx-auto" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-6 text-sm text-red-400">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="luxury-card rounded-2xl p-10 text-center space-y-3">
          <Trophy className="h-10 w-10 text-[#D4AF37]/60 mx-auto" />
          <p className="text-sm text-[var(--text-secondary)]">
            No matching players found yet. Register and play ranked games to appear on the leaderboard.
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((p, idx) => {
              const winPct = p.games_played > 0 ? Math.round((p.wins / p.games_played) * 100) : 0;
              return (
                <Link
                  key={p.id}
                  href={`/profile/${p.username}`}
                  className="luxury-card rounded-2xl p-5 border border-[#D4AF37]/30 hover:border-[#D4AF37] transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/15 px-3 py-1 text-xs font-bold text-[#F3D37A]">
                      {idx === 0 ? <Crown className="h-3.5 w-3.5" /> : <Award className="h-3.5 w-3.5" />}
                      #{idx + 1}
                    </span>
                    <span className="font-mono text-xl font-extrabold text-[#D4AF37]">{p.rating}</span>
                  </div>
                  <div className="font-display text-lg font-bold truncate">{p.display_name || p.username}</div>
                  <div className="text-xs text-[var(--text-secondary)]">@{p.username}</div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-3">
                    <span>
                      {p.wins}W / {p.losses}L / {p.draws}D
                    </span>
                    <span className="font-semibold text-[#F3D37A]">{winPct}% Win</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Full Table */}
          <div className="luxury-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-white/[0.03] text-xs uppercase tracking-wider text-[#D4AF37]">
                  <tr>
                    <th className="px-4 py-3.5">{t("leaderboard.rank")}</th>
                    <th className="px-4 py-3.5">{t("leaderboard.player")}</th>
                    <th className="px-4 py-3.5">{t("leaderboard.rating")}</th>
                    <th className="px-4 py-3.5">{t("leaderboard.record")}</th>
                    <th className="px-4 py-3.5 text-right">{t("leaderboard.winRate")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((p, idx) => {
                    const winPct = p.games_played > 0 ? Math.round((p.wins / p.games_played) * 100) : 0;
                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-[#D4AF37]">#{idx + 1}</td>
                        <td className="px-4 py-3">
                          <Link href={`/profile/${p.username}`} className="font-semibold hover:text-[#D4AF37]">
                            {p.display_name || p.username}
                          </Link>
                          <div className="text-xs text-[var(--text-secondary)]">@{p.username}</div>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-[#F3D37A]">{p.rating}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                          {p.wins} / {p.losses} / {p.draws}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold">
                          {winPct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
