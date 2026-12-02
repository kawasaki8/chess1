"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Crown, Loader2, Trophy, Users } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { createClient } from "@/lib/supabase/client";
import type { Tournament } from "@/types/database";

export default function TournamentsPage() {
  const { supabaseReady, t } = useApp();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase
      .from("tournaments")
      .select("*")
      .order("starts_at", { ascending: true })
      .then(({ data }) => {
        if (data) setTournaments(data as Tournament[]);
        setLoading(false);
      });
  }, []);

  const filtered = tournaments.filter((item) =>
    statusFilter === "all" ? true : item.status === statusFilter
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3D37A]">{t("tournaments.title")}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("tournaments.subtitle")}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: "All" },
              { id: "registration_open", label: "Open" },
              { id: "in_progress", label: "Live" },
              { id: "completed", label: "Completed" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                statusFilter === f.id ? "gold-btn" : "luxury-card text-[var(--text-secondary)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {!supabaseReady ? (
        <div className="luxury-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
          Connect Supabase in <code className="font-mono text-[#F3D37A]">.env.local</code> to load and register for live tournaments.
        </div>
      ) : loading ? (
        <div className="py-12 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37] mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="luxury-card rounded-2xl p-10 text-center space-y-3">
          <Crown className="h-10 w-10 text-[#D4AF37]/60 mx-auto" />
          <p className="text-sm text-[var(--text-secondary)]">
            No tournaments found in this category yet. Admins can create tournaments in the Admin Panel.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((tourney) => (
            <Link
              key={tourney.id}
              href={`/tournaments/${tourney.id}`}
              className="luxury-card rounded-2xl p-6 flex flex-col justify-between space-y-4 hover:border-[#D4AF37]/60 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#D4AF37]/15 px-3 py-0.5 text-[11px] font-bold uppercase text-[#D4AF37]">
                    {tourney.format} • {tourney.time_control}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                    {tourney.status.replace("_", " ")}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#F3D37A]">{tourney.title}</h2>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                  {tourney.description || "Official TemurLang Chess championship event."}
                </p>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 text-[#D4AF37]" />
                    {tourney.prize_pool}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Max {tourney.max_participants}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>{new Date(tourney.starts_at).toLocaleString()}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
