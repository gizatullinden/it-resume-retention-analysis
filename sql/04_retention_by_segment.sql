-- Шаг 4. Rolling retention на 7-й и 30-й день по сегментам активации.
-- Вопрос: удерживаются ли лучше те, кто зашёл сразу после регистрации?
-- Вход до даты регистрации выделяется в отдельную строку, если аномалия встретилась.

WITH user_reg AS (
    SELECT
        id                AS user_id,
        date_joined::date AS reg_date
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
activation AS (
    -- только активированные пользователи (JOIN)
    SELECT
        ur.user_id,
        fe.first_entry_date,
        CASE
            WHEN fe.first_entry_date - ur.reg_date = 0             THEN '0 дней'
            WHEN fe.first_entry_date - ur.reg_date BETWEEN 1 AND 3 THEN '1–3 дня'
            WHEN fe.first_entry_date - ur.reg_date BETWEEN 4 AND 7 THEN '4–7 дней'
            WHEN fe.first_entry_date - ur.reg_date > 7            THEN 'более 7 дней'
            ELSE 'вход до даты регистрации'
        END AS activation_segment
    FROM user_reg ur
    JOIN first_entry fe
        ON ur.user_id = fe.user_id
),
entries AS (
    SELECT
        a.user_id,
        a.activation_segment,
        ue.entry_at::date - a.first_entry_date AS lifetime_day
    FROM activation a
    JOIN userentry ue
        ON a.user_id = ue.user_id
),
base AS (
    SELECT
        activation_segment,
        COUNT(DISTINCT user_id) AS total_users
    FROM entries
    GROUP BY activation_segment
),
days AS (
    SELECT unnest(ARRAY[7, 30]) AS day
)
SELECT
    b.activation_segment,
    b.total_users,
    d.day,
    COUNT(DISTINCT e.user_id) AS retained_users,
    ROUND(COUNT(DISTINCT e.user_id) * 100.0 / NULLIF(b.total_users, 0), 2) AS retention_pct
FROM base b
CROSS JOIN days d
LEFT JOIN entries e
    ON  e.activation_segment = b.activation_segment
    AND e.lifetime_day >= d.day
GROUP BY b.activation_segment, b.total_users, d.day
ORDER BY b.activation_segment, d.day;
