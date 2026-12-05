-- Границы выборки, доступные даты входов и часовой пояс SQL-сессии.
WITH cohort AS (
    SELECT id, date_joined
    FROM users
    WHERE date_joined >= DATE '2021-12-01'
      AND date_joined <  DATE '2022-04-22'
)
SELECT
    MIN(date_joined)::date AS first_reg_date,
    MAX(date_joined)::date AS last_reg_date,
    (SELECT MAX(e.entry_at)::date FROM userentry e JOIN cohort c ON c.id = e.user_id)
        AS cohort_last_entry_date,
    (SELECT MAX(entry_at)::date FROM userentry) AS snapshot_last_entry_date,
    current_setting('TimeZone') AS session_time_zone,
    COUNT(*) AS registered_users,
    COUNT(*) FILTER (
        WHERE EXISTS (
            SELECT 1
            FROM userentry e
            WHERE e.user_id = cohort.id AND e.entry_at::date < cohort.date_joined::date
        )
    ) AS users_with_entry_before_registration
FROM cohort;
