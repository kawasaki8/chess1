export type LanguageCode = "en" | "uz" | "ru";
export type ThemeMode = "dark" | "light";
export type BoardThemeId = "obsidian-gold" | "royal-walnut" | "emerald-slate" | "midnight-marble";
export type PieceThemeId = "royal-staunton" | "imperial-gold" | "neo-minimal";

export type UserRole = "user" | "moderator" | "admin";
export type GameMode = "online" | "private" | "matchmaking" | "computer" | "local";
export type GameStatus = "waiting" | "active" | "completed" | "aborted";
export type GameResult = "1-0" | "0-1" | "1/2-1/2" | "*";
export type GameTermination =
  | "checkmate"
  | "resignation"
  | "timeout"
  | "stalemate"
  | "insufficient_material"
  | "threefold_repetition"
  | "fifty_move"
  | "draw_agreement"
  | "aborted";

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  country: string | null;
  bio: string | null;
  rating: number;
  peak_rating: number;
  games_played: number;
  wins: number;
  losses: number;
  draws: number;
  role: UserRole;
  is_banned: boolean;
  preferred_language: LanguageCode;
  theme_mode: ThemeMode;
  board_theme: BoardThemeId;
  piece_theme: PieceThemeId;
  sound_enabled: boolean;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GameRecord {
  id: string;
  room_code: string | null;
  mode: GameMode;
  status: GameStatus;
  white_id: string | null;
  black_id: string | null;
  white_username: string;
  black_username: string;
  time_control_initial_sec: number;
  time_control_increment_sec: number;
  white_time_ms: number;
  black_time_ms: number;
  fen: string;
  pgn: string;
  turn: "w" | "b";
  result: GameResult;
  termination: GameTermination | null;
  winner_id: string | null;
  draw_offer_by: string | null;
  is_rated: boolean;
  white_rating_before: number | null;
  black_rating_before: number | null;
  white_rating_after: number | null;
  black_rating_after: number | null;
  last_move_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MoveRecord {
  id: string;
  game_id: string;
  move_number: number;
  ply: number;
  color: "w" | "b";
  san: string;
  uci: string;
  from_square: string;
  to_square: string;
  promotion: string | null;
  fen_after: string;
  time_remaining_ms: number | null;
  player_id: string | null;
  created_at: string;
}

export interface Tournament {
  id: string;
  title: string;
  slug: string;
  description: string;
  format: "swiss" | "arena" | "knockout";
  time_control: string;
  max_participants: number;
  min_rating: number;
  status: "upcoming" | "registration_open" | "in_progress" | "completed" | "cancelled";
  starts_at: string;
  ends_at: string | null;
  prize_pool: string;
  is_featured: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TournamentParticipant {
  id: string;
  tournament_id: string;
  user_id: string;
  score: number;
  wins: number;
  losses: number;
  draws: number;
  tiebreak: number;
  seed: number | null;
  status: "registered" | "active" | "withdrawn";
  joined_at: string;
  profile?: Pick<Profile, "id" | "username" | "display_name" | "rating" | "avatar_url" | "country">;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  points: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  achievement?: Achievement;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ReportRecord {
  id: string;
  reporter_id: string | null;
  reported_user_id: string | null;
  game_id: string | null;
  reason: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  resolved_by: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformStats {
  total_players: number;
  total_games: number;
  active_games: number;
  active_tournaments: number;
  total_moves: number;
}
