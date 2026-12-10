-- +goose Up
-- Calendário oficial: MG 24–27 MAI + 1–3 JUN; SP 7–10 + 14–17 JUN; RJ 21–23 + 28–30 JUN.

UPDATE tournament_events
SET dates_label = '24–27 MAI e 1–3 JUN',
    dates_short = '24 MAI a 3 JUN',
    month_code = 'MAI',
    session_dates = ARRAY[
        '2026-05-24'::date, '2026-05-25'::date, '2026-05-26'::date, '2026-05-27'::date,
        '2026-06-01'::date, '2026-06-02'::date, '2026-06-03'::date
    ]::date[]
WHERE slug = 'bsak-2026-mg';

UPDATE tournament_events
SET dates_label = '7–10 e 14–17 JUN',
    dates_short = '7 a 17 JUN',
    month_code = 'JUN',
    session_dates = ARRAY[
        '2026-06-07'::date, '2026-06-08'::date, '2026-06-09'::date, '2026-06-10'::date,
        '2026-06-14'::date, '2026-06-15'::date, '2026-06-16'::date, '2026-06-17'::date
    ]::date[]
WHERE slug = 'bsak-2026-sp';

UPDATE tournament_events
SET dates_label = '21–23 e 28–30 JUN',
    dates_short = '21 a 30 JUN',
    month_code = 'JUN',
    session_dates = ARRAY[
        '2026-06-21'::date, '2026-06-22'::date, '2026-06-23'::date,
        '2026-06-28'::date, '2026-06-29'::date, '2026-06-30'::date
    ]::date[]
WHERE slug = 'bsak-2026-rj';

-- Remove slots livres/held sem inscrição ativa nestas etapas (inclui dias fora do novo calendário).
DELETE FROM tournament_time_slots ts
USING tournament_events e
WHERE ts.event_id = e.id
  AND e.slug IN ('bsak-2026-mg', 'bsak-2026-sp', 'bsak-2026-rj')
  AND ts.status IN ('open', 'held')
  AND NOT EXISTS (
      SELECT 1
      FROM tournament_registrations r
      WHERE r.time_slot_id = ts.id
        AND r.payment_status IN ('pending', 'paid')
  );

-- Reseed turnos de 20 min só nos dias oficiais atualizados.
INSERT INTO tournament_time_slots (id, event_id, starts_at, ends_at, status)
SELECT
    gen_random_uuid(),
    e.id,
    ((d::timestamp + make_interval(mins => 9 * 60 + slot_i * 20)) AT TIME ZONE 'America/Sao_Paulo'),
    ((d::timestamp + make_interval(mins => 9 * 60 + slot_i * 20 + 20)) AT TIME ZONE 'America/Sao_Paulo'),
    'open'
FROM tournament_events e
CROSS JOIN LATERAL unnest(e.session_dates) AS d
CROSS JOIN generate_series(0, 32) AS slot_i
WHERE e.slug IN ('bsak-2026-mg', 'bsak-2026-sp', 'bsak-2026-rj')
ON CONFLICT (event_id, starts_at) DO NOTHING;

-- +goose Down
UPDATE tournament_events
SET dates_label = '24 / 25 / 26 MAI',
    dates_short = '24 a 26 MAI',
    month_code = 'MAI',
    session_dates = ARRAY[
        '2026-05-24'::date, '2026-05-25'::date, '2026-05-26'::date
    ]::date[]
WHERE slug = 'bsak-2026-mg';

UPDATE tournament_events
SET dates_label = '24–26 · 31 MAI e 1–3 · 7–10 JUN',
    dates_short = '24 MAI a 10 JUN',
    month_code = 'MAI',
    session_dates = ARRAY[
        '2026-05-24'::date, '2026-05-25'::date, '2026-05-26'::date, '2026-05-31'::date,
        '2026-06-01'::date, '2026-06-02'::date, '2026-06-03'::date,
        '2026-06-07'::date, '2026-06-08'::date, '2026-06-09'::date, '2026-06-10'::date
    ]::date[]
WHERE slug = 'bsak-2026-sp';

UPDATE tournament_events
SET dates_label = '14–17 e 21–24 JUN',
    dates_short = '14 a 24 JUN',
    month_code = 'JUN',
    session_dates = ARRAY[
        '2026-06-14'::date, '2026-06-15'::date, '2026-06-16'::date, '2026-06-17'::date,
        '2026-06-21'::date, '2026-06-22'::date, '2026-06-23'::date, '2026-06-24'::date
    ]::date[]
WHERE slug = 'bsak-2026-rj';
