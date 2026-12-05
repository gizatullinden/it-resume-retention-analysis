-- Шаг 2. Сегменты активации и их доля среди всех пользователей.
-- Сегмент зависит от того, через сколько дней после регистрации
-- пользователь впервые зашёл на платформу.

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
    SELECT
        ur.user_id,
        CASE
            WHEN fe.first_entry_date IS NULL                    THEN 'не активировался'
            WHEN fe.first_entry_date - ur.reg_date = 0          THEN '0 дней'
            WHEN fe.first_entry_date - ur.reg_date BETWEEN 1 AND 3 THEN '1–3 дня'
            WHEN fe.first_entry_date - ur.reg_date BETWEEN 4 AND 7 THEN '4–7 дней'
            WHEN fe.first_entry_date - ur.reg_date > 7           THEN 'более 7 дней'
            ELSE 'вход до даты регистрации'
        END AS activation_segment
    FROM user_reg ur
    LEFT JOIN first_entry fe
        ON ur.user_id = fe.user_id
)
SELECT
    activation_segment,
    COUNT(*) AS users_cnt,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS users_pct
FROM activation
GROUP BY activation_segment
ORDER BY users_cnt DESC;
