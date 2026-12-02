"use client";

import React from "react";
import Link from "next/link";
import { TemurLangLogo } from "@/components/brand/TemurLangLogo";
import { useApp } from "@/components/providers/AppProvider";

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] pb-20 lg:pb-10 pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <TemurLangLogo size={42} showText subtitle />
            <p className="max-w-md text-sm text-[var(--text-secondary)] leading-relaxed">
              {t("home.hero.subtitle")}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#D4AF37] mb-3">
              Arena
            </h3>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <Link href="/play" className="hover:text-[#D4AF37] transition-colors">
                  {t("nav.play")}
                </Link>
              </li>
              <li>
                <Link href="/learn" className="hover:text-[#D4AF37] transition-colors">
                  {t("nav.learn")}
                </Link>
              </li>
              <li>
                <Link href="/tournaments" className="hover:text-[#D4AF37] transition-colors">
                  {t("nav.tournaments")}
                </Link>
              </li>
              <li>
                <Link href="/leaderboard" className="hover:text-[#D4AF37] transition-colors">
                  {t("nav.leaderboard")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#D4AF37] mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-[var(--text-secondary)]">
              <li>
                <Link href="/profile" className="hover:text-[#D4AF37] transition-colors">
                  {t("nav.profile")}
                </Link>
              </li>
              <li>
                <Link href="/settings" className="hover:text-[#D4AF37] transition-colors">
                  {t("nav.settings")}
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-[#D4AF37] transition-colors">
                  {t("nav.login")}
                </Link>
              </li>
              <li>
                <a
                  href="https://fide.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  FIDE Chess Laws
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-secondary)]">
          <p>© {new Date().getFullYear()} TEMURLANG CHESS. {t("brand.tagline")}</p>
          <div className="flex items-center gap-4">
            <Link href="/sitemap.xml" className="hover:text-[#D4AF37]">
              Sitemap
            </Link>
            <Link href="/robots.txt" className="hover:text-[#D4AF37]">
              Robots
            </Link>
            <span className="text-[#D4AF37]/80">Mobile &amp; PWA Ready</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
