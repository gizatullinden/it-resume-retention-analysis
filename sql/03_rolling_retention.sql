-- Шаг 3. Rolling retention активированных пользователей
-- на 1, 3, 7, 14 и 30-й день.
--
-- Rolling retention дня N показывает долю пользователей, которые
-- заходили на платформу в день N или позже (отсчёт от первого входа).

WITH user_reg AS (
    SELECT id AS user_id
    FROM users
    WHERE date_joined >= DATE '2021-12-01'
      AND date_joined <  DATE '2022-04-22'
),
first_entry AS (
    SELECT
        user_id,
        MIN(entry_at::date) AS first_entry_date
    FROM userentry
    GROUP BY user_id
),
entries AS (
    -- каждый вход пользователя и его «день жизни» от первого входа;
    -- JOIN оставляет только тех, кто заходил хотя бы раз
    SELECT
        ur.user_id,
        ue.entry_at::date - fe.first_entry_date AS lifetime_day
    FROM user_reg ur
    JOIN first_entry fe ON ur.user_id = fe.user_id
    JOIN userentry  ue ON ur.user_id = ue.user_id
),
base AS (
    SELECT COUNT(DISTINCT user_id) AS total_users
    FROM entries
),
days AS (
    SELECT unnest(ARRAY[1, 3, 7, 14, 30]) AS day
)
SELECT
    d.day,
    COUNT(DISTINCT e.user_id) AS retained_users,
    ROUND(COUNT(DISTINCT e.user_id) * 100.0 / NULLIF(b.total_users, 0), 2) AS retention_pct
FROM days d
LEFT JOIN entries e
    ON e.lifetime_day >= d.day
CROSS JOIN base b
GROUP BY d.day, b.total_users
ORDER BY d.day;
