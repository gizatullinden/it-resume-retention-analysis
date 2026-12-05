-- Покрытие по дням после первого входа без изменения исходных метрик.
-- Для проверки на подтверждённую дату замени NULL::date в params на дату
-- последнего полностью наблюдаемого дня. Иначе используется последний
-- день со входами во всём снимке как ориентир.
WITH params AS (
    SELECT NULL::date AS observation_end
),
observation AS (
    SELECT
        COALESCE(p.observation_end, (SELECT MAX(entry_at)::date FROM userentry)) AS end_date,
        p.observation_end IS NOT NULL AS end_date_supplied
    FROM params p
),
cohort AS (
    SELECT id, date_joined::date AS registration_date
    FROM users
    WHERE date_joined >= DATE '2021-12-01'
      AND date_joined <  DATE '2022-04-22'
),
activated AS (
    SELECT
        c.id,
        c.registration_date,
        MIN(e.entry_at::date) AS first_entry_date
    FROM cohort c
    CROSS JOIN observation o
    JOIN userentry e ON e.user_id = c.id AND e.entry_at::date <= o.end_date
    GROUP BY c.id, c.registration_date
),
segments AS (
    SELECT
        first_entry_date,
        CASE
            WHEN first_entry_date = registration_date THEN '0 дней'
            WHEN first_entry_date - registration_date BETWEEN 1 AND 3 THEN '1–3 дня'
            WHEN first_entry_date - registration_date BETWEEN 4 AND 7 THEN '4–7 дней'
            WHEN first_entry_date - registration_date > 7 THEN 'более 7 дней'
            ELSE 'вход до даты регистрации'
        END AS segment
    FROM activated
),
horizons(day) AS (
    VALUES (1), (3), (7), (14), (30)
)
SELECT
    o.end_date AS observation_end,
    o.end_date_supplied,
    h.day,
    COALESCE(s.segment, 'все активированные') AS segment,
    COUNT(s.first_entry_date) AS activated_users,
    COUNT(*) FILTER (WHERE o.end_date - s.first_entry_date >= h.day) AS users_with_enough_days,
    COUNT(*) FILTER (WHERE o.end_date - s.first_entry_date < h.day) AS users_with_short_follow_up
FROM horizons h
CROSS JOIN observation o
LEFT JOIN segments s ON TRUE
GROUP BY o.end_date, o.end_date_supplied, h.day, GROUPING SETS ((s.segment), ())
HAVING GROUPING(s.segment) = 1 OR COUNT(s.first_entry_date) > 0
ORDER BY h.day, GROUPING(s.segment) DESC, segment;
