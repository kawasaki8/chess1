import React from "react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { HomeClient } from "@/components/home/HomeClient";
import type { GameRecord, PlatformStats, Tournament } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabaseConfigured = isSupabaseConfigured();
  let stats: PlatformStats | null = null;
  let featuredTournaments: Tournament[] = [];
  let recentGames: GameRecord[] = [];

  if (supabaseConfigured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [statsRes, tourneyRes, gamesRes] = await Promise.all([
        supabase.rpc("get_platform_stats"),
        supabase
          .from("tournaments")
          .select("*")
          .in("status", ["registration_open", "in_progress", "upcoming"])
          .order("is_featured", { ascending: false })
          .order("starts_at", { ascending: true })
          .limit(4),
        supabase
          .from("games")
          .select("*")
          .eq("status", "completed")
          .order("updated_at", { ascending: false })
          .limit(5),
      ]);

      if (statsRes.data) stats = statsRes.data as PlatformStats;
      if (tourneyRes.data) featuredTournaments = tourneyRes.data as Tournament[];
      if (gamesRes.data) recentGames = gamesRes.data as GameRecord[];
    }
  }

  return (
    <HomeClient
      stats={stats}
      featuredTournaments={featuredTournaments}
      recentGames={recentGames}
      supabaseConfigured={supabaseConfigured}
    />
  );
}
