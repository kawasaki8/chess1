"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { translate } from "@/lib/i18n/translations";
import type {
  BoardThemeId,
  LanguageCode,
  NotificationRecord,
  PieceThemeId,
  Profile,
  ThemeMode,
} from "@/types/database";

interface AppPreferences {
  language: LanguageCode;
  theme: ThemeMode;
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;
  soundEnabled: boolean;
}

interface AppContextValue {
  supabaseReady: boolean;
  user: User | null;
  profile: Profile | null;
  authLoading: boolean;
  preferences: AppPreferences;
  notifications: NotificationRecord[];
  unreadCount: number;
  t: (key: string) => string;
  setLanguage: (lang: LanguageCode) => void;
  setTheme: (theme: ThemeMode) => void;
  setBoardTheme: (board: BoardThemeId) => void;
  setPieceTheme: (piece: PieceThemeId) => void;
  setSoundEnabled: (enabled: boolean) => void;
  savePreferencesToProfile: (overrides?: Partial<AppPreferences>) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const DEFAULT_PREFERENCES: AppPreferences = {
  language: "en",
  theme: "dark",
  boardTheme: "obsidian-gold",
  pieceTheme: "royal-staunton",
  soundEnabled: true,
};

const STORAGE_KEY = "temurlang_chess_prefs_v1";

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const supabaseReady = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(supabaseReady);
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  // Load local preferences on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppPreferences>;
        setPreferences((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === "light") {
      root.classList.add("light");
      root.classList.remove("dark");
    } else {
      root.classList.add("dark");
      root.classList.remove("light");
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage errors
    }
  }, [preferences]);

  const fetchProfileAndNotifications = useCallback(
    async (uid: string) => {
      const supabase = createClient();
      if (!supabase) return;

      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", uid)
        .maybeSingle();

      if (prof) {
        const typedProfile = prof as Profile;
        setProfile(typedProfile);
        setPreferences((prev) => ({
          language: typedProfile.preferred_language || prev.language,
          theme: typedProfile.theme_mode || prev.theme,
          boardTheme: typedProfile.board_theme || prev.boardTheme,
          pieceTheme: typedProfile.piece_theme || prev.pieceTheme,
          soundEnabled: typedProfile.sound_enabled ?? prev.soundEnabled,
        }));
      }

      const { data: notifs } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(15);

      if (notifs) {
        setNotifications(notifs as NotificationRecord[]);
      }
    },
    []
  );

  // Subscribe to Supabase auth state
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      const currentUser = data.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchProfileAndNotifications(currentUser.id).finally(() => {
          if (mounted) setAuthLoading(false);
        });
      } else {
        setAuthLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        fetchProfileAndNotifications(nextUser.id);
      } else {
        setProfile(null);
        setNotifications([]);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfileAndNotifications]);

  // Realtime notifications subscription
  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as NotificationRecord, ...prev].slice(0, 15));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const setLanguage = useCallback((language: LanguageCode) => {
    setPreferences((prev) => ({ ...prev, language }));
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, theme }));
  }, []);

  const setBoardTheme = useCallback((boardTheme: BoardThemeId) => {
    setPreferences((prev) => ({ ...prev, boardTheme }));
  }, []);

  const setPieceTheme = useCallback((pieceTheme: PieceThemeId) => {
    setPreferences((prev) => ({ ...prev, pieceTheme }));
  }, []);

  const setSoundEnabled = useCallback((soundEnabled: boolean) => {
    setPreferences((prev) => ({ ...prev, soundEnabled }));
  }, []);

  const savePreferencesToProfile = useCallback(
    async (overrides?: Partial<AppPreferences>) => {
      const merged = { ...preferences, ...overrides };
      setPreferences(merged);
      if (!user) return {};

      const supabase = createClient();
      if (!supabase) return {};

      const { error } = await supabase
        .from("profiles")
        .update({
          preferred_language: merged.language,
          theme_mode: merged.theme,
          board_theme: merged.boardTheme,
          piece_theme: merged.pieceTheme,
          sound_enabled: merged.soundEnabled,
        })
        .eq("id", user.id);

      if (error) return { error: error.message };
      await fetchProfileAndNotifications(user.id);
      return {};
    },
    [preferences, user, fetchProfileAndNotifications]
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfileAndNotifications(user.id);
    }
  }, [user, fetchProfileAndNotifications]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      const supabase = createClient();
      if (!supabase || !user) return;
      await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    },
    [user]
  );

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    setNotifications([]);
  }, []);

  const t = useCallback(
    (key: string) => translate(preferences.language, key),
    [preferences.language]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const value: AppContextValue = {
    supabaseReady,
    user,
    profile,
    authLoading,
    preferences,
    notifications,
    unreadCount,
    t,
    setLanguage,
    setTheme,
    setBoardTheme,
    setPieceTheme,
    setSoundEnabled,
    savePreferencesToProfile,
    refreshProfile,
    markNotificationRead,
    signOut,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
