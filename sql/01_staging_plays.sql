-- 01_staging_plays.sql
-- Normalises multi-source NBL play-by-play events (ESPN half-court feet & Rosetta 0-100 full-court)
-- into a single clean half-court coordinate frame:
--   x in [0, 100] (left sideline to right sideline, rim center at 50)
--   y in [0, 100] (baseline at 0 to half-court line at 100)

CREATE OR REPLACE TEMP TABLE stg_raw_plays (
    season          VARCHAR,
    source_system   VARCHAR,
    game_id         VARCHAR,
    period_num      INTEGER,
    clock_display   VARCHAR,
    team_code       VARCHAR,
    action_type     VARCHAR,
    scoring_play    BOOLEAN,
    points_scored   INTEGER,
    player1_id      VARCHAR,
    player2_id      VARCHAR,
    raw_x           DOUBLE,
    raw_y           DOUBLE
);

INSERT INTO stg_raw_plays VALUES
    ('2025-26', 'rosetta', '2025-nzb-mel-01', 1, '08:22', 'NZB', '3pt', TRUE, 3, 'sam-mennenga', 'parker-jackson-cartwright', 82.4, 24.0),
    ('2025-26', 'rosetta', '2025-nzb-mel-01', 1, '05:44', 'NZB', '2pt', TRUE, 2, 'carlin-davison', 'parker-jackson-cartwright', 94.1, 49.0),
    ('2026-27', 'espn',    '2026-nzb-ill-01', 2, '04:11', 'NZB', '3pt', TRUE, 3, 'sam-mennenga', 'carlin-davison', 42.0, 22.0);

CREATE OR REPLACE TEMP VIEW stg_plays_normalised AS
SELECT
    season,
    source_system,
    game_id,
    period_num,
    clock_display,
    team_code,
    action_type,
    scoring_play,
    points_scored,
    player1_id AS scorer_id,
    player2_id AS assister_id,
    CASE
        WHEN source_system = 'espn' AND raw_x BETWEEN 0 AND 50 THEN ROUND((raw_x / 50.0) * 100.0, 1)
        WHEN source_system = 'rosetta' THEN ROUND(raw_y, 1)
        ELSE NULL
    END AS court_x,
    CASE
        WHEN source_system = 'espn' AND raw_y BETWEEN 0 AND 47 THEN ROUND((raw_y / 47.0) * 100.0, 1)
        WHEN source_system = 'rosetta' AND raw_x <= 50 THEN ROUND((raw_x / 50.0) * 100.0, 1)
        WHEN source_system = 'rosetta' AND raw_x > 50 THEN ROUND(((100.0 - raw_x) / 50.0) * 100.0, 1)
        ELSE NULL
    END AS court_y
FROM stg_raw_plays
WHERE raw_x > -1000 AND raw_y > -1000;

SELECT season, team_code, COUNT(*) AS staged_events, MIN(court_x) AS min_x, MAX(court_y) AS max_y
FROM stg_plays_normalised
GROUP BY season, team_code
ORDER BY season, team_code;
