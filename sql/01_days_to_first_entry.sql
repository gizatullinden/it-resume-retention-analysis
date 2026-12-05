-- Шаг 1. Сколько дней проходит от регистрации до первого входа.
-- LEFT JOIN сохраняет пользователей, которые зарегистрировались,
-- но ни разу не заходили на платформу (first_entry_date = NULL).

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
)
SELECT
    ur.user_id,
    ur.reg_date,
    fe.first_entry_date,
    fe.first_entry_date - ur.reg_date AS days_to_first_entry
FROM user_reg ur
LEFT JOIN first_entry fe
    ON ur.user_id = fe.user_id;
