"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Check, Loader2, Plus, ShieldAlert, Trophy, Users } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { createClient } from "@/lib/supabase/client";
import type { PlatformStats, Profile, ReportRecord, Tournament, UserRole } from "@/types/database";

export default function AdminPage() {
  const { user, profile, authLoading, supabaseReady } = useApp();

  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [users, setUsers] = useState<Profile[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  // Create tournament form
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState<"swiss" | "arena" | "knockout">("swiss");
  const [timeControl, setTimeControl] = useState("10+0");
  const [maxParticipants, setMaxParticipants] = useState(64);
  const [prizePool, setPrizePool] = useState("TemurLang Royal Trophy");
  const [startsAt, setStartsAt] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const isAuthorized = profile?.role === "admin" || profile?.role === "moderator";

  const loadAdminData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !isAuthorized) {
      setLoading(false);
      return;
    }

    const [statsRes, usersRes, tourneyRes, reportsRes] = await Promise.all([
      supabase.rpc("get_platform_stats"),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("tournaments").select("*").order("starts_at", { ascending: false }).limit(25),
      supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(30),
    ]);

    if (statsRes.data) setStats(statsRes.data as PlatformStats);
    if (usersRes.data) setUsers(usersRes.data as Profile[]);
    if (tourneyRes.data) setTournaments(tourneyRes.data as Tournament[]);
    if (reportsRes.data) setReports(reportsRes.data as ReportRecord[]);
    setLoading(false);
  }, [isAuthorized]);

  useEffect(() => {
    if (!authLoading) {
      loadAdminData();
    }
  }, [authLoading, loadAdminData]);

  const handleToggleBan = async (target: Profile) => {
    setActionError(null);
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.rpc("admin_update_user_status", {
      p_target_user_id: target.id,
      p_is_banned: !target.is_banned,
    });
    if (error) {
      setActionError(error.message);
      return;
    }
    await loadAdminData();
  };

  const handleRoleChange = async (target: Profile, nextRole: UserRole) => {
    setActionError(null);
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.rpc("admin_update_user_status", {
      p_target_user_id: target.id,
      p_role: nextRole,
    });
    if (error) {
      setActionError(error.message);
      return;
    }
    await loadAdminData();
  };

  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    if (!title.trim() || !startsAt) {
      setActionError("Tournament title and start date/time are required.");
      return;
    }
    const supabase = createClient();
    if (!supabase || !user) return;

    setCreating(true);
    const slug = `${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}-${Date.now().toString().slice(-4)}`;

    const { error } = await supabase.from("tournaments").insert({
      title: title.trim(),
      slug,
      description: description.trim(),
      format,
      time_control: timeControl,
      max_participants: maxParticipants,
      status: "registration_open",
      starts_at: new Date(startsAt).toISOString(),
      prize_pool: prizePool.trim() || "TemurLang Grand Trophy",
      is_featured: true,
      created_by: user.id,
    });
    setCreating(false);

    if (error) {
      setActionError(error.message);
      return;
    }

    setTitle("");
    setDescription("");
    await loadAdminData();
  };

  const handleTournamentStatus = async (id: string, status: Tournament["status"]) => {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("tournaments").update({ status }).eq("id", id);
    if (error) setActionError(error.message);
    else await loadAdminData();
  };

  const handleReportStatus = async (id: string, status: ReportRecord["status"]) => {
    const supabase = createClient();
    if (!supabase || !user) return;
    const { error } = await supabase
      .from("reports")
      .update({ status, resolved_by: user.id })
      .eq("id", id);
    if (error) setActionError(error.message);
    else await loadAdminData();
  };

  if (authLoading || loading) {
    return (
      <div className="py-16 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#D4AF37] mx-auto" />
      </div>
    );
  }

  if (!supabaseReady || !user || !isAuthorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="luxury-card rounded-2xl p-8 space-y-3">
          <ShieldAlert className="h-10 w-10 text-red-400 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#F3D37A]">Restricted Admin Access</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            This console requires an authenticated account with <code className="font-mono">admin</code> or{" "}
            <code className="font-mono">moderator</code> role in Supabase <code className="font-mono">profiles</code>.
          </p>
          <Link href="/" className="gold-outline-btn inline-block rounded-xl px-5 py-2 text-xs font-semibold">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#F3D37A]">Admin Command Center</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage users, tournaments, moderation reports, and live platform telemetry.
        </p>
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
          {actionError}
        </div>
      )}

      {/* Platform Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: "Players", value: stats?.total_players ?? 0 },
          { label: "Completed Games", value: stats?.total_games ?? 0 },
          { label: "Active Games", value: stats?.active_games ?? 0 },
          { label: "Active Tournaments", value: stats?.active_tournaments ?? 0 },
          { label: "Total Moves", value: stats?.total_moves ?? 0 },
        ].map((s) => (
          <div key={s.label} className="luxury-card rounded-2xl p-4 text-center">
            <div className="font-mono text-2xl font-bold text-[#D4AF37]">{s.value}</div>
            <div className="text-xs text-[var(--text-secondary)]">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Create Tournament + Tournament List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreateTournament} className="lg:col-span-5 luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Plus className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Publish Tournament</h2>
          </div>

          <input
            type="text"
            required
            placeholder="Tournament Title (e.g. Samarkand Open)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "swiss" | "arena" | "knockout")}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            >
              <option value="swiss">Swiss</option>
              <option value="arena">Arena</option>
              <option value="knockout">Knockout</option>
            </select>
            <input
              type="text"
              value={timeControl}
              onChange={(e) => setTimeControl(e.target.value)}
              placeholder="10+0"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={2}
              max={512}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
          </div>

          <input
            type="text"
            placeholder="Prize Pool"
            value={prizePool}
            onChange={(e) => setPrizePool(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm"
          />

          <textarea
            rows={2}
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm"
          />

          <button type="submit" disabled={creating} className="gold-btn w-full rounded-xl py-2.5 text-sm">
            {creating ? "Creating..." : "Create Tournament"}
          </button>
        </form>

        <div className="lg:col-span-7 luxury-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Trophy className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Tournament Management</h2>
          </div>
          {tournaments.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">No tournaments created yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {tournaments.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-sm">{item.title}</div>
                    <div className="text-[var(--text-secondary)]">
                      {item.format} • {item.time_control} • {new Date(item.starts_at).toLocaleDateString()}
                    </div>
                  </div>
                  <select
                    value={item.status}
                    onChange={(e) => handleTournamentStatus(item.id, e.target.value as Tournament["status"])}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="registration_open">Registration Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* User Management */}
      <div className="luxury-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#D4AF37]">
          <Users className="h-5 w-5" />
          <h2 className="font-display text-lg font-bold">User Management</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] text-[#D4AF37] uppercase">
              <tr>
                <th className="py-2 pr-4">Username</th>
                <th className="py-2 pr-4">Rating</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-semibold">@{u.username}</td>
                  <td className="py-2.5 pr-4 font-mono">{u.rating}</td>
                  <td className="py-2.5 pr-4">
                    <select
                      disabled={profile?.role !== "admin" || u.id === user.id}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1 text-xs"
                    >
                      <option value="user">user</option>
                      <option value="moderator">moderator</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className={u.is_banned ? "text-red-400 font-semibold" : "text-emerald-400"}>
                      {u.is_banned ? "Banned" : "Active"}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    {u.id !== user.id && profile?.role === "admin" && (
                      <button
                        type="button"
                        onClick={() => handleToggleBan(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 px-2.5 py-1 text-xs text-red-400 hover:bg-red-500/10"
                      >
                        <Ban className="h-3 w-3" />
                        <span>{u.is_banned ? "Unban" : "Ban"}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reports & Moderation */}
      <div className="luxury-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#D4AF37]">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="font-display text-lg font-bold">Reports &amp; Moderation</h2>
        </div>
        {reports.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">No player reports submitted.</p>
        ) : (
          <div className="space-y-2.5">
            {reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#F3D37A]">{r.reason}</div>
                  <div className="text-[var(--text-secondary)]">{r.details}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="uppercase text-[var(--text-secondary)]">{r.status}</span>
                  {r.status === "open" && (
                    <button
                      type="button"
                      onClick={() => handleReportStatus(r.id, "resolved")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-emerald-400"
                    >
                      <Check className="h-3 w-3" /> Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
