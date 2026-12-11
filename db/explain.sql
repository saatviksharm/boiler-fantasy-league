-- Shows which index MySQL picks for each important query ("key" column).
-- Run: mysql -u root -t fantasy_league < db/explain.sql

SELECT 'Report: fantasy team = 1  (also the Add/Drop roster list)' AS query_1;
EXPLAIN FORMAT=TRADITIONAL
SELECT * FROM Player WHERE fantasy_team_id = 1 ORDER BY draft_rank;

SELECT 'Report: position = RB, draft rank 1 to 24' AS query_2;
EXPLAIN FORMAT=TRADITIONAL
SELECT * FROM Player WHERE position_code = 'RB' AND draft_rank BETWEEN 1 AND 24 ORDER BY draft_rank;

SELECT 'Report: pro team = Detroit Lions' AS query_3;
EXPLAIN FORMAT=TRADITIONAL
SELECT * FROM Player WHERE pro_team_id = 11 ORDER BY draft_rank;

SELECT 'Report: total points at least 200' AS query_4;
EXPLAIN FORMAT=TRADITIONAL
SELECT * FROM Player WHERE total_points >= 200 ORDER BY draft_rank;

SELECT 'Dropdown: fantasy teams' AS query_5;
EXPLAIN FORMAT=TRADITIONAL
SELECT team_id, team_name, owner_name FROM FantasyTeam ORDER BY team_name;

SELECT 'Dropdown: pro teams' AS query_6;
EXPLAIN FORMAT=TRADITIONAL
SELECT pro_team_id, city, nickname, abbreviation FROM ProTeam ORDER BY city;

SELECT 'Dropdown: positions' AS query_7;
EXPLAIN FORMAT=TRADITIONAL
SELECT position_code, position_name FROM Position ORDER BY position_name;
