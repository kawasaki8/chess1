"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Crown, Home, Swords, Trophy } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t } = useApp();

  const items = [
    { href: "/", label: t("nav.home"), icon: Home },
    { href: "/play", label: t("nav.play"), icon: Swords },
    { href: "/learn", label: t("nav.learn"), icon: BookOpen },
    { href: "/tournaments", label: t("nav.tournaments"), icon: Crown },
    { href: "/leaderboard", label: t("nav.leaderboard"), icon: Trophy },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? "text-[#D4AF37]" : "text-[var(--text-secondary)]"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "drop-shadow-[0_0_8px_rgba(212,175,55,0.5)]" : ""}`} />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
