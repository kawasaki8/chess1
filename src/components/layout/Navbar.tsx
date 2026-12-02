"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  Crown,
  Globe,
  Home,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  Swords,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react";
import { TemurLangLogo } from "@/components/brand/TemurLangLogo";
import { useApp } from "@/components/providers/AppProvider";
import type { LanguageCode } from "@/types/database";

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    profile,
    preferences,
    setLanguage,
    t,
    notifications,
    unreadCount,
    markNotificationRead,
    signOut,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = [
    { href: "/", label: t("nav.home"), icon: Home },
    { href: "/play", label: t("nav.play"), icon: Swords },
    { href: "/learn", label: t("nav.learn"), icon: BookOpen },
    { href: "/tournaments", label: t("nav.tournaments"), icon: Crown },
    { href: "/leaderboard", label: t("nav.leaderboard"), icon: Trophy },
    { href: "/settings", label: t("nav.settings"), icon: Settings },
  ];

  const isAdmin = profile?.role === "admin" || profile?.role === "moderator";

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center focus:outline-none">
          <TemurLangLogo size={36} showText />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
          {navItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30"
                  : "text-[#D4AF37]/80 hover:text-[#D4AF37] hover:bg-[#D4AF37]/10"
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              <span>{t("nav.admin")}</span>
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Quick Language Switcher */}
          <div className="hidden sm:flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 text-xs">
            <Globe className="h-3.5 w-3.5 text-[#D4AF37] mr-1.5" />
            {(["uz", "en", "ru"] as LanguageCode[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-1.5 py-0.5 rounded uppercase font-semibold transition-colors ${
                  preferences.language === lang
                    ? "bg-[#D4AF37] text-[#0B0B0F]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
                aria-label={`Switch language to ${lang}`}
              >
                {lang}
              </button>
            ))}
          </div>

          {user ? (
            <>
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[#D4AF37]/50"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-[#0B0B0F]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl luxury-card p-3 z-50">
                    <div className="mb-2 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                        No notifications yet.
                      </p>
                    ) : (
                      <ul className="max-h-64 space-y-2 overflow-y-auto">
                        {notifications.map((n) => (
                          <li
                            key={n.id}
                            onClick={() => markNotificationRead(n.id)}
                            className={`cursor-pointer rounded-lg p-2.5 text-xs transition-colors ${
                              n.is_read
                                ? "bg-white/[0.02] text-[var(--text-secondary)]"
                                : "bg-[#D4AF37]/10 border border-[#D4AF37]/25 text-[var(--text-primary)]"
                            }`}
                          >
                            <div className="font-semibold">{n.title}</div>
                            <p className="mt-0.5 opacity-85">{n.message}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <Link
                href="/profile"
                className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-3 py-1.5 text-sm font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/20"
              >
                <UserIcon className="h-4 w-4" />
                <span className="max-w-[110px] truncate">{profile?.username || t("nav.profile")}</span>
                {profile && (
                  <span className="rounded bg-[#0B0B0F] px-1.5 py-0.5 font-mono text-xs text-[#F3D37A]">
                    {profile.rating}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => signOut()}
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-red-400"
                title={t("nav.logout")}
                aria-label={t("nav.logout")}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/auth/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:text-[#D4AF37]"
              >
                {t("nav.login")}
              </Link>
              <Link
                href="/auth/register"
                className="gold-btn rounded-lg px-4 py-2 text-sm"
              >
                {t("nav.register")}
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40"
                      : "bg-[var(--bg-card)] text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-[var(--bg-card)] px-3 py-2.5 text-sm font-medium text-[#D4AF37]"
              >
                <ShieldAlert className="h-4 w-4" />
                <span>{t("nav.admin")}</span>
              </Link>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-1.5">
              {(["uz", "en", "ru"] as LanguageCode[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 rounded text-xs uppercase font-bold ${
                    preferences.language === lang
                      ? "bg-[#D4AF37] text-[#0B0B0F]"
                      : "bg-[var(--bg-card)] text-[var(--text-secondary)]"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-[#D4AF37]/15 px-3 py-1.5 text-xs font-semibold text-[#D4AF37]"
                >
                  {profile?.username || t("nav.profile")}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-400"
                >
                  {t("nav.logout")}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  className="gold-btn rounded-lg px-3 py-1.5 text-xs"
                >
                  {t("nav.register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
