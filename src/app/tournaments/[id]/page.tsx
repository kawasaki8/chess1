"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, Crown, Loader2, Trophy, Users } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { createClient } from "@/lib/supabase/client";
import type { Tournament, TournamentParticipant } from "@/types/database";

export default function TournamentDetailPage() {
  const params = useParams<{ id: string }>();
  const tournamentId = params?.id;
  const { user, supabaseReady, t } = useApp();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [participants, setParticipants] = useState<TournamentParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !tournamentId) {
      setLoading(false);
      return;
    }

    const [tRes, pRes] = await Promise.all([
      supabase.from("tournaments").select("*").eq("id", tournamentId).maybeSingle(),
      supabase
        .from("tournament_participants")
        .select("*, profile:profiles(id, username, display_name, rating, avatar_url, country)")
        .eq("tournament_id", tournamentId)
        .neq("status", "withdrawn")
        .order("score", { ascending: false })
        .order("tiebreak", { ascending: false }),
    ]);

    if (tRes.data) setTournament(tRes.data as Tournament);
    if (pRes.data) setParticipants(pRes.data as TournamentParticipant[]);
    setLoading(false);
  }, [tournamentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isRegistered = Boolean(user && participants.some((p) => p.user_id === user.id));

  const handleRegister = async () => {
    setError(null);
    const supabase = createClient();
    if (!supabase || !user || !tournament) return;
    setBusy(true);
    const { error: rpcErr } = await supabase.rpc("register_for_tournament", {
      p_tournament_id: tournament.id,
    });
    setBusy(false);
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    await loadData();
  };

  const handleWithdraw = async () => {
    setError(null);
    const supabase = createClient();
    if (!supabase || !user || !tournament) return;
    setBusy(true);
    const { error: rpcErr } = await supabase.rpc("withdraw_from_tournament", {
      p_tournament_id: tournament.id,
    });
    setBusy(false);
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    await loadData();
  };

  if (!supabaseReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center luxury-card mt-8 rounded-2xl">
        Supabase is not configured yet.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#D4AF37] mx-auto" />
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center luxury-card mt-8 rounded-2xl">
        <h1 className="font-display text-2xl font-bold text-[#F3D37A]">Tournament Not Found</h1>
        <Link href="/tournaments" className="gold-outline-btn mt-4 inline-block rounded-xl px-4 py-2 text-xs">
          Back to Tournaments
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <Link href="/tournaments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:underline">
        <ArrowLeft className="h-4 w-4" />
        <span>All Tournaments</span>
      </Link>

      {/* Header Card */}
      <div className="luxury-card rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#D4AF37]/15 px-3 py-1 text-xs font-bold uppercase text-[#D4AF37]">
              {tournament.format} • {tournament.time_control}
            </span>
            <span className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs uppercase text-[var(--text-secondary)]">
              {tournament.status.replace("_", " ")}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#F3D37A]">{tournament.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">{tournament.description}</p>
          <div className="flex flex-wrap gap-5 pt-2 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-[#D4AF37]" />
              {tournament.prize_pool}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#D4AF37]" />
              {participants.length} / {tournament.max_participants}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#D4AF37]" />
              {new Date(tournament.starts_at).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="shrink-0">
          {!user ? (
            <Link href="/auth/login" className="gold-btn rounded-xl px-6 py-3 text-sm inline-block">
              Sign In to Register
            </Link>
          ) : isRegistered ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleWithdraw}
              className="gold-outline-btn rounded-xl px-6 py-3 text-sm font-semibold"
            >
              {t("tournaments.withdraw")}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || tournament.status !== "registration_open"}
              onClick={handleRegister}
              className="gold-btn rounded-xl px-6 py-3 text-sm"
            >
              {busy ? "Processing..." : t("tournaments.register")}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-400">
          {error}
        </p>
      )}

      {/* Standings & Participants */}
      <div className="luxury-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
          <Crown className="h-5 w-5 text-[#D4AF37]" />
          <h2 className="font-display text-lg font-bold text-[#F3D37A]">
            {t("tournaments.standings")} &amp; {t("tournaments.participants")}
          </h2>
        </div>

        {participants.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
            No participants registered yet. Be the first challenger!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-[#D4AF37] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="py-2.5 pr-4">#</th>
                  <th className="py-2.5 pr-4">Player</th>
                  <th className="py-2.5 pr-4">Elo</th>
                  <th className="py-2.5 pr-4">W / D / L</th>
                  <th className="py-2.5 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {participants.map((p, idx) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-mono text-[#D4AF37]">{idx + 1}</td>
                    <td className="py-2.5 pr-4 font-semibold">
                      {p.profile ? (
                        <Link href={`/profile/${p.profile.username}`} className="hover:text-[#D4AF37]">
                          {p.profile.display_name || p.profile.username}
                        </Link>
                      ) : (
                        "Player"
                      )}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{p.profile?.rating ?? "—"}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[var(--text-secondary)]">
                      {p.wins} / {p.draws} / {p.losses}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-[#F3D37A]">
                      {p.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
