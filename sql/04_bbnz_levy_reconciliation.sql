-- 04_bbnz_levy_reconciliation.sql
-- CFO-ready reconciliation template: matches GameDay National Registration Form (NRF)
-- player counts and age bands ($5 U14 / $10 15-19 / $15 20+) against collected levy revenue.

CREATE OR REPLACE TEMP TABLE stg_nrf_registrations (
    reg_id        VARCHAR,
    assoc_code    VARCHAR,
    role_type     VARCHAR,
    age_years     INTEGER,
    levy_paid_nzd DOUBLE
);

INSERT INTO stg_nrf_registrations VALUES
    ('NRF-001', 'AKL', 'Player', 12, 5.0),
    ('NRF-002', 'AKL', 'Player', 17, 10.0),
    ('NRF-003', 'HAR', 'Player', 22, 10.0), -- Under-billed band example ($10 vs $15 expected)
    ('NRF-004', 'WLG', 'Coach',  35, 0.0),
    ('NRF-005', 'CBA', 'Player', 16, 10.0);

CREATE OR REPLACE TEMP VIEW rpt_levy_reconciliation AS
WITH expected AS (
    SELECT
        reg_id,
        assoc_code,
        role_type,
        age_years,
        levy_paid_nzd,
        CASE
            WHEN role_type <> 'Player' THEN 0.0
            WHEN age_years <= 14 THEN 5.0
            WHEN age_years <= 19 THEN 10.0
            ELSE 15.0
        END AS expected_levy_nzd
    FROM stg_nrf_registrations
)
SELECT
    assoc_code,
    COUNT(*) AS total_registrations,
    SUM(CASE WHEN role_type = 'Player' THEN 1 ELSE 0 END) AS player_count,
    ROUND(SUM(expected_levy_nzd), 2) AS expected_levy_nzd,
    ROUND(SUM(levy_paid_nzd), 2) AS collected_levy_nzd,
    ROUND(SUM(levy_paid_nzd) - SUM(expected_levy_nzd), 2) AS variance_nzd
FROM expected
GROUP BY assoc_code
ORDER BY variance_nzd ASC, assoc_code;

SELECT * FROM rpt_levy_reconciliation;
