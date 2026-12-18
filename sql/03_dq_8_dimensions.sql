-- 03_dq_8_dimensions.sql
-- Reusable 8-Dimension Data Quality Gate over staged play-by-play and assist edge tables.

CREATE OR REPLACE TEMP VIEW dq_play_audit AS
WITH checks AS (
    SELECT
        COUNT(*) AS total_rows,
        SUM(CASE WHEN scorer_id IS NOT NULL AND team_code IS NOT NULL THEN 1 ELSE 0 END) AS complete_rows,
        SUM(CASE WHEN court_x BETWEEN 0.0 AND 100.0 AND court_y BETWEEN 0.0 AND 100.0 THEN 1 ELSE 0 END) AS valid_coord_rows,
        SUM(CASE WHEN assister_id IS NULL OR assister_id <> scorer_id THEN 1 ELSE 0 END) AS valid_integrity_rows,
        SUM(CASE WHEN points_scored IN (2, 3) THEN 1 ELSE 0 END) AS valid_points_rows
    FROM stg_plays_normalised
)
SELECT
    'Completeness' AS dimension,
    ROUND(100.0 * complete_rows / NULLIF(total_rows, 0), 2) AS pass_rate_pct
FROM checks
UNION ALL
SELECT
    'Validity' AS dimension,
    ROUND(100.0 * valid_coord_rows / NULLIF(total_rows, 0), 2) AS pass_rate_pct
FROM checks
UNION ALL
SELECT
    'Integrity' AS dimension,
    ROUND(100.0 * valid_integrity_rows / NULLIF(total_rows, 0), 2) AS pass_rate_pct
FROM checks
UNION ALL
SELECT
    'Accuracy' AS dimension,
    ROUND(100.0 * valid_points_rows / NULLIF(total_rows, 0), 2) AS pass_rate_pct
FROM checks;

SELECT dimension, pass_rate_pct FROM dq_play_audit;
