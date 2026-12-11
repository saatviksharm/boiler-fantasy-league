-- Indexes for Stage 3. Run after schema.sql (and seed.sql).
-- Each one supports a query the app really runs (Indexes slide 90: index the
-- WHERE attributes of the important queries). See docs/STAGE3.md.
USE fantasy_league;

-- Player -----------------------------------------------------------------
-- Composite keys: equality column first, then the range / ORDER BY column,
-- so the matching entries are next to each other in the index (slide 79).

-- Report filtered by fantasy team, and the two lists on the Add/Drop page
CREATE INDEX idx_player_team_rank ON Player (fantasy_team_id, draft_rank);

-- Report filtered by position (with or without a draft rank range)
CREATE INDEX idx_player_position_rank ON Player (position_code, draft_rank);

-- Report filtered by pro team
CREATE INDEX idx_player_proteam_rank ON Player (pro_team_id, draft_rank);

-- Report filtered by a total points range
CREATE INDEX idx_player_points ON Player (total_points);

-- Dropdowns --------------------------------------------------------------
-- Each index holds every column its dropdown query needs, already sorted.

CREATE INDEX idx_fantasyteam_name ON FantasyTeam (team_name, owner_name);
CREATE INDEX idx_proteam_city     ON ProTeam (city, nickname, abbreviation);
CREATE INDEX idx_position_name    ON Position (position_name);

-- Already there without CREATE INDEX: the primary keys (clustered, slide 91)
-- and the UNIQUE index on Player.draft_rank, which supports the report's
-- draft rank range filter.
