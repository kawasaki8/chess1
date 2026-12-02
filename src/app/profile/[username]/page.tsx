"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Award, Flag, Loader2, Trophy } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { createClient } from "@/lib/supabase/client";
import type { GameRecord, Profile, UserAchievement } from "@/types/database";

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const username = params?.username;
  const { user, supabaseReady } = useApp();

  const [target, setTarget] = useState<Profile | null>(null);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportReason, setReportReason] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!username || !supabaseReady) {
      setLoading(false);
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase
      .from("profiles")
      .select("*")
      .ilike("username", username)
      .maybeSingle()
      .then(async ({ data }) => {
        if (!data) {
          setLoading(false);
          return;
        }
        const prof = data as Profile;
        setTarget(prof);

        const [gamesRes, achRes] = await Promise.all([
          supabase
            .from("games")
            .select("*")
            .or(`white_id.eq.${prof.id},black_id.eq.${prof.id}`)
            .eq("status", "completed")
            .order("updated_at", { ascending: false })
            .limit(10),
          supabase
            .from("user_achievements")
            .select("*, achievement:achievements(*)")
            .eq("user_id", prof.id),
        ]);

        if (gamesRes.data) setGames(gamesRes.data as GameRecord[]);
        if (achRes.data) setAchievements(achRes.data as UserAchievement[]);
        setLoading(false);
      });
  }, [username, supabaseReady]);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !target || !reportReason.trim()) return;
    const supabase = createClient();
    if (!supabase) return;

    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      reported_user_id: target.id,
      reason: reportReason.trim(),
      details: `Reported from profile /profile/${target.username}`,
    });

    if (error) {
      setReportMsg(error.message);
    } else {
      setReportMsg("Report submitted to moderators.");
      setReportReason("");
      setReportOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#D4AF37] mx-auto" />
      </div>
    );
  }

  if (!target) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center luxury-card mt-8 rounded-2xl">
        <h1 className="font-display text-2xl font-bold text-[#F3D37A]">Player Not Found</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          No player with username @{username} was found.
        </p>
      </div>
    );
  }

  const winPct = target.games_played > 0 ? Math.round((target.wins / target.games_played) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="luxury-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3D37A]">
            {target.display_name || target.username}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            @{target.username} • {target.country || "UZ"}
          </p>
          {target.bio && <p className="mt-2 text-xs text-[var(--text-secondary)]">{target.bio}</p>}
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs uppercase text-[var(--text-secondary)]">Rating</div>
            <div className="font-display text-3xl font-extrabold text-[#D4AF37]">{target.rating}</div>
          </div>
          {user && user.id !== target.id && (
            <button
              type="button"
              onClick={() => setReportOpen((v) => !v)}
              className="rounded-xl border border-red-500/35 bg-red-500/10 p-2.5 text-red-400 hover:bg-red-500/20"
              title="Report Player"
            >
              <Flag className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {reportOpen && (
        <form onSubmit={handleReportSubmit} className="luxury-card rounded-2xl p-4 space-y-3">
          <label className="block text-xs font-bold uppercase text-[#D4AF37]">
            Report @{target.username} to Moderation
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe issue (fair play, abuse, etc.)"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <button type="submit" className="gold-btn rounded-xl px-4 py-2 text-xs">
              Submit Report
            </button>
          </div>
        </form>
      )}
      {reportMsg && <p className="text-xs text-[#F3D37A]">{reportMsg}</p>}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: "Games", value: target.games_played },
          { label: "Wins", value: target.wins },
          { label: "Losses", value: target.losses },
          { label: "Draws", value: target.draws },
          { label: "Win %", value: `${winPct}%` },
        ].map((s) => (
          <div key={s.label} className="luxury-card rounded-2xl p-4 text-center">
            <div className="font-mono text-xl font-bold text-[#F3D37A]">{s.value}</div>
            <div className="text-xs text-[var(--text-secondary)]">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="luxury-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="font-display text-lg font-bold text-[#F3D37A]">Achievements</h2>
          </div>
          {achievements.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No achievements unlocked yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {achievements.map((a) => (
                <li key={a.id} className="rounded-lg border border-[#D4AF37]/25 bg-[#D4AF37]/10 p-2.5">
                  <span className="font-bold text-[#F3D37A]">{a.achievement?.title}</span>
                  <p className="text-[var(--text-secondary)]">{a.achievement?.description}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="luxury-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="font-display text-lg font-bold text-[#F3D37A]">Recent Games</h2>
          </div>
          {games.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No completed games yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {games.map((g) => (
                <li key={g.id} className="flex justify-between rounded-lg border border-[var(--border-subtle)] p-2.5">
                  <span>
                    {g.white_username} vs {g.black_username}
                  </span>
                  <span className="font-mono font-bold text-[#F3D37A]">{g.result}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
