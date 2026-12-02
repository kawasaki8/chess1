import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PlayArena } from "@/components/chess/PlayArena";

export const metadata: Metadata = {
  title: "Play Chess",
  description:
    "Play chess online against Stockfish AI, challenge friends in private rooms, or enter ranked real-time matchmaking on TemurLang Chess.",
};

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-[var(--text-secondary)]">
          Loading royal chessboard...
        </div>
      }
    >
      <PlayArena />
    </Suspense>
  );
}
