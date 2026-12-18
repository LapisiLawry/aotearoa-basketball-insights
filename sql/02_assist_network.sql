-- 02_assist_network.sql
-- Aggregates directed passer -> scorer edges, points generated, and 2pt/3pt split
-- from staged play-by-play rows in sql/01_staging_plays.sql.

CREATE OR REPLACE TEMP VIEW mart_assist_edges AS
SELECT
    season,
    team_code,
    assister_id AS passer_id,
    scorer_id   AS shooter_id,
    COUNT(*) AS assist_count,
    SUM(points_scored) AS points_generated,
    SUM(CASE WHEN points_scored = 2 THEN 1 ELSE 0 END) AS two_pt_assists,
    SUM(CASE WHEN points_scored = 3 THEN 1 ELSE 0 END) AS three_pt_assists,
    ROUND(AVG(court_x), 1) AS avg_shot_x,
    ROUND(AVG(court_y), 1) AS avg_shot_y
FROM stg_plays_normalised
WHERE scoring_play = TRUE
  AND assister_id IS NOT NULL
  AND scorer_id IS NOT NULL
  AND assister_id <> scorer_id
GROUP BY season, team_code, assister_id, scorer_id;

SELECT
    season,
    team_code,
    passer_id,
    shooter_id,
    assist_count,
    points_generated
FROM mart_assist_edges
ORDER BY season DESC, assist_count DESC, points_generated DESC;
