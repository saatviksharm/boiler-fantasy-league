USE fantasy_league;

DROP PROCEDURE IF EXISTS PlayerReport;

DELIMITER //
CREATE PROCEDURE PlayerReport (
    IN p_team_id       INTEGER,
    IN p_position_code VARCHAR(3),
    IN p_pro_team_id   INTEGER,
    IN p_min_points    DECIMAL(6,1),
    IN p_max_points    DECIMAL(6,1),
    IN p_min_rank      INTEGER,
    IN p_max_rank      INTEGER
)
BEGIN
    SELECT p.player_id,
           CONCAT(p.first_name, ' ', p.last_name)              AS player_name,
           p.position_code,
           pt.abbreviation                                      AS pro_team,
           COALESCE(ft.team_name, 'Free agent')                 AS fantasy_team,
           p.draft_rank,
           p.games_played,
           p.total_points,
           ROUND(p.total_points / NULLIF(p.games_played, 0), 1) AS points_per_game
    FROM Player AS p
    JOIN ProTeam AS pt          ON pt.pro_team_id = p.pro_team_id
    LEFT OUTER JOIN FantasyTeam AS ft ON ft.team_id = p.fantasy_team_id
    WHERE (p_team_id IS NULL
           OR (p_team_id = 0 AND p.fantasy_team_id IS NULL)
           OR p.fantasy_team_id = p_team_id)
      AND (p_position_code IS NULL OR p.position_code = p_position_code)
      AND (p_pro_team_id   IS NULL OR p.pro_team_id   = p_pro_team_id)
      AND (p_min_points    IS NULL OR p.total_points >= p_min_points)
      AND (p_max_points    IS NULL OR p.total_points <= p_max_points)
      AND (p_min_rank      IS NULL OR p.draft_rank >= p_min_rank)
      AND (p_max_rank      IS NULL OR p.draft_rank <= p_max_rank)
    ORDER BY p.draft_rank;

    SELECT COUNT(*)                                              AS num_players,
           COUNT(p.total_points)                                 AS num_with_stats,
           ROUND(AVG(p.draft_rank), 1)                           AS avg_draft_rank,
           ROUND(AVG(p.total_points), 1)                         AS avg_points,
           ROUND(SUM(p.total_points) / NULLIF(SUM(p.games_played), 0), 1) AS avg_points_per_game,
           MAX(p.total_points)                                   AS max_points,
           MIN(p.total_points)                                   AS min_points
    FROM Player AS p
    WHERE (p_team_id IS NULL
           OR (p_team_id = 0 AND p.fantasy_team_id IS NULL)
           OR p.fantasy_team_id = p_team_id)
      AND (p_position_code IS NULL OR p.position_code = p_position_code)
      AND (p_pro_team_id   IS NULL OR p.pro_team_id   = p_pro_team_id)
      AND (p_min_points    IS NULL OR p.total_points >= p_min_points)
      AND (p_max_points    IS NULL OR p.total_points <= p_max_points)
      AND (p_min_rank      IS NULL OR p.draft_rank >= p_min_rank)
      AND (p_max_rank      IS NULL OR p.draft_rank <= p_max_rank);
END //
DELIMITER ;
