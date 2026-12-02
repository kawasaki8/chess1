-- ============================================================================
-- TEMURLANG CHESS - System Achievements Catalog
-- ============================================================================
-- Inserts the platform's official achievement badges (idempotent).

insert into public.achievements (code, title, description, icon, category, points) values
  ('first_game', 'First Campaign', 'Complete your first rated or casual match on TemurLang Chess.', 'swords', 'milestones', 10),
  ('first_victory', 'Sovereign Triumph', 'Achieve your first victory against an opponent.', 'crown', 'milestones', 20),
  ('tactician_10', 'Sharp Tactician', 'Solve 10 tactical puzzles in the Academy.', 'zap', 'training', 25),
  ('rating_1400', 'Amir Ascendant', 'Reach an Elo rating of 1400.', 'shield', 'rating', 40),
  ('rating_1800', 'Grand Vizier', 'Reach an Elo rating of 1800.', 'award', 'rating', 80),
  ('rating_2200', 'TemurLang Master', 'Reach an Elo rating of 2200.', 'trophy', 'rating', 150),
  ('tournament_entrant', 'Arena Challenger', 'Register for an official TemurLang Chess tournament.', 'flag', 'tournaments', 30),
  ('scholar_complete', 'Academy Graduate', 'Complete all beginner chess academy lessons.', 'book-open', 'training', 35)
on conflict (code) do update set
  title = excluded.title,
  description = excluded.description,
  icon = excluded.icon,
  category = excluded.category,
  points = excluded.points;
