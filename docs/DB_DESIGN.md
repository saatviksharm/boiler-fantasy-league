# Stage 2 – Database Design: Boiler Fantasy League

The app tracks players in a fantasy football league. Users add, edit and delete
players (Requirement 1) and run a filtered player report with statistics
(Requirement 2). The database is MySQL. The SQL that creates it is in
`db/schema.sql`, the sample data is in `db/seed.sql`, and the report's stored
procedure is in `db/procedures.sql`.

## Tables

Primary keys are **bold**; foreign keys are marked FK → the table they reference.

| Table | Columns | Primary key | Foreign keys |
|---|---|---|---|
| League | **league_id**, league_name, season_year | league_id | – |
| FantasyTeam | **team_id**, team_name, owner_name, league_id | team_id | league_id → League(league_id) |
| ProTeam | **pro_team_id**, city, nickname, abbreviation (UNIQUE) | pro_team_id | – |
| Position | **position_code**, position_name | position_code | – |
| Player *(main table)* | **player_id**, first_name, last_name, position_code, pro_team_id, fantasy_team_id, draft_rank (UNIQUE), games_played, total_points | player_id | position_code → Position(position_code); pro_team_id → ProTeam(pro_team_id); fantasy_team_id → FantasyTeam(team_id), ON DELETE SET NULL |

In relational-schema notation (key underlined in the slides, shown here in bold):

- League(**league_id**, league_name, season_year)
- FantasyTeam(**team_id**, team_name, owner_name, league_id)
- ProTeam(**pro_team_id**, city, nickname, abbreviation)
- Position(**position_code**, position_name)
- Player(**player_id**, first_name, last_name, position_code, pro_team_id, fantasy_team_id, draft_rank, games_played, total_points)

## Why it looks like this

**Keys and foreign keys (RelationalModel slides 24–27).** Every table has a
primary key. Player.position_code, Player.pro_team_id and
Player.fantasy_team_id are foreign keys, so MySQL enforces referential
integrity: you cannot give a player a team or position that does not exist.
FantasyTeam.league_id is a foreign key to League.

**Free agents.** A player who is not on any fantasy team has
`fantasy_team_id = NULL` (Views_Nulls_Updates slides cover NULLs). If a fantasy
team is deleted, its players become free agents (`ON DELETE SET NULL`) instead
of being deleted.

**Normalization (Normalization slides 54–59).** Each table's only
non-trivial functional dependencies come from its key, for example
`player_id → first_name, last_name, position_code, …` and
`pro_team_id → city, nickname, abbreviation` and `draft_rank → player_id` (draft_rank is a candidate key, so it is a superkey too). So in every FD X → A, X is a
superkey, which is the BCNF definition on slide 59. Information is not repeated:
a pro team's city or a position's full name is stored once in its own table and
referenced by key, instead of being copied into every Player row.

**No stored totals.** Averages, points per game and counts are computed by the
report query, not stored in the tables, so they can never get out of date when
a player is edited or deleted.

**Candidate key.** draft_rank is UNIQUE, so it is also a candidate key of
Player (no two players can share a draft spot). player_id stays the primary key
because a player's draft rank could change, and foreign keys should point at a
value that never changes.

**Unknown stats are NULL.** games_played and total_points are NULL when a
player's stats are not loaded yet. The report's AVG, MAX and MIN skip NULLs,
and COUNT(total_points) counts only players that have stats
(Views_Nulls_Updates slides).

**Constraints.** `CHECK (draft_rank >= 1)` and
`CHECK (games_played BETWEEN 0 AND 17)` reject bad data at the database level.
MySQL 8.0.16+ enforces CHECK constraints.

## Sample data

- 32 real NFL teams (ProTeam).
- The top 100 players from the 2026 ESPN Fantasy Football Draft Kit, PPR Top 300
  (updated Sept 8 2026). draft_rank is ESPN's overall rank.
- 10 fantasy teams that drafted those players in snake order: picks 1–10 go to
  teams 1–10, picks 11–20 go back from team 10 to team 1, and so on.
- games_played / total_points are real 2026 PPR stats through week 9 for the 63
  players in statsniper.com's top-100 scorers list. The other 37 are NULL.

## SQL in code (SQLInCode slides 11, 29, 30)

The slides say the project must use at least two of: prepared statements,
stored procedures, ORM. This app uses two:

1. **Prepared statements** for every query in `server/index.js`
   (`pool.execute(sql, [values])` with `?` placeholders). User input is sent as
   parameters, never glued into the SQL string, which prevents SQL injection
   (slide 29).
2. **A stored procedure**, `PlayerReport`, for the Requirement 2 report
   (StoredProcedures_Triggers slides 4–8: `CREATE PROCEDURE` with `IN`
   parameters, `DELIMITER //`). The server calls it with a prepared
   `CALL PlayerReport(?, ?, ?, ?, ?, ?, ?)`.

## Which pages use which tables

| Page | Writes to | Reads from (dropdowns) |
|---|---|---|
| Manage players (Req. 1) | Player (INSERT, UPDATE, DELETE) | Position, ProTeam, FantasyTeam |
| Player report (Req. 2) | – | Position, ProTeam, FantasyTeam (dropdowns); Player + ProTeam + FantasyTeam via `PlayerReport` |
