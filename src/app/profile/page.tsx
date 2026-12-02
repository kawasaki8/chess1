"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, Crown, Loader2, Save, Swords, Trophy } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { createClient } from "@/lib/supabase/client";
import type { GameRecord, UserAchievement } from "@/types/database";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, authLoading, supabaseReady, refreshProfile } = useApp();

  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("UZ");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const [recentGames, setRecentGames] = useState<GameRecord[]>([]);
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);

  useEffect(() => {
    if (!authLoading && supabaseReady && !user) {
      router.replace("/auth/login?redirect=/profile");
    }
  }, [authLoading, supabaseReady, user, router]);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name || profile.username);
    setCountry(profile.country || "UZ");
    setBio(profile.bio || "");
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    if (!supabase) return;

    supabase
      .from("games")
      .select("*")
      .or(`white_id.eq.${user.id},black_id.eq.${user.id}`)
      .eq("status", "completed")
      .order("updated_at", { ascending: false })
      .limit(10)
      .then(({ data }) => {
        if (data) setRecentGames(data as GameRecord[]);
      });

    supabase
      .from("user_achievements")
      .select("*, achievement:achievements(*)")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (data) setAchievements(data as UserAchievement[]);
      });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    setSaveMsg(null);
    setSaveErr(null);

    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim() || profile?.username,
        country: country.trim().toUpperCase().slice(0, 4) || "UZ",
        bio: bio.trim().slice(0, 280),
      })
      .eq("id", user.id);

    setSaving(false);
    if (error) {
      setSaveErr(error.message);
      return;
    }

    await refreshProfile();
    setSaveMsg("Profile updated.");
  };

  if (authLoading) {
    return (
      <div className="py-16 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#D4AF37] mx-auto" />
      </div>
    );
  }

  if (!supabaseReady) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="luxury-card rounded-2xl p-6 text-center text-sm text-[var(--text-secondary)]">
          Supabase is not configured. Add credentials in <code className="font-mono text-[#F3D37A]">.env.local</code> to access user profiles.
        </div>
      </div>
    );
  }

  if (!user || !profile) return null;

  const winPct =
    profile.games_played > 0 ? Math.round((profile.wins / profile.games_played) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      {/* Top Profile Banner */}
      <div className="luxury-card rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl border-2 border-[#D4AF37] bg-[#D4AF37]/15 font-display text-2xl font-bold text-[#F3D37A]">
            {profile.username.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3D37A]">
                {profile.display_name || profile.username}
              </h1>
              <span className="rounded bg-[#D4AF37]/15 px-2 py-0.5 text-xs font-mono text-[#D4AF37]">
                {profile.country || "UZ"}
              </span>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">@{profile.username}</p>
            {profile.bio && <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-lg">{profile.bio}</p>}
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">Current Elo</div>
            <div className="font-display text-3xl font-extrabold text-[#D4AF37]">{profile.rating}</div>
            <div className="text-xs text-[var(--text-secondary)]">Peak: {profile.peak_rating}</div>
          </div>
          <Link href="/play" className="gold-btn rounded-xl px-5 py-3 text-sm inline-flex items-center gap-2">
            <Swords className="h-4 w-4" />
            <span>Play Match</span>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: "Games Played", value: profile.games_played },
          { label: "Wins", value: profile.wins },
          { label: "Losses", value: profile.losses },
          { label: "Draws", value: profile.draws },
          { label: "Win %", value: `${winPct}%` },
        ].map((s) => (
          <div key={s.label} className="luxury-card rounded-2xl p-4 text-center">
            <div className="font-mono text-2xl font-bold text-[#F3D37A]">{s.value}</div>
            <div className="mt-1 text-xs text-[var(--text-secondary)]">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Edit Profile */}
        <form onSubmit={handleSave} className="lg:col-span-5 luxury-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F3D37A]">Edit Public Profile</h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF37] mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF37] mb-1">
              Country Code
            </label>
            <input
              type="text"
              maxLength={4}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm uppercase focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#D4AF37] mb-1">
              Bio
            </label>
            <textarea
              rows={3}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          {saveMsg && (
            <p className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {saveMsg}
            </p>
          )}
          {saveErr && <p className="text-xs text-red-400">{saveErr}</p>}

          <button
            type="submit"
            disabled={saving}
            className="gold-btn w-full rounded-xl py-2.5 text-sm inline-flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save Profile</span>
          </button>
        </form>

        {/* Achievements + Recent Games */}
        <div className="lg:col-span-7 space-y-6">
          <div className="luxury-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#D4AF37]" />
              <h2 className="font-display text-lg font-bold text-[#F3D37A]">Achievements</h2>
            </div>
            {achievements.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Complete matches and join tournaments to unlock TemurLang Chess achievements.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {achievements.map((ua) => (
                  <div
                    key={ua.id}
                    className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 flex items-start gap-3"
                  >
                    <Crown className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-[#F3D37A]">
                        {ua.achievement?.title || "Unlocked Badge"}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {ua.achievement?.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="luxury-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#D4AF37]" />
              <h2 className="font-display text-lg font-bold text-[#F3D37A]">Recent Games</h2>
            </div>
            {recentGames.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No completed online games yet.</p>
            ) : (
              <div className="space-y-2">
                {recentGames.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-4 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold">
                        {g.white_username} vs {g.black_username}
                      </span>
                      <div className="text-[var(--text-secondary)] capitalize">
                        {g.mode} • {g.termination?.replace("_", " ")}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-[#F3D37A]">{g.result}</span>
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
