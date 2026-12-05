-- Границы выборки и последняя дата входа пользователей этой выборки.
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
        AS last_entry_date,
    COUNT(*) AS registered_users
FROM cohort;
