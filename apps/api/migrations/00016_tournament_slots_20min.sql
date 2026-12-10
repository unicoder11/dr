-- +goose Up
-- Turnos de 20 minutos (09:00–09:20 … 19:40–20:00).
-- Remove slots livres/held sem inscrição ativa e reseeda em blocos de 20 min.

DELETE FROM tournament_time_slots ts
WHERE ts.status IN ('open', 'held')
  AND NOT EXISTS (
      SELECT 1
      FROM tournament_registrations r
      WHERE r.time_slot_id = ts.id
        AND r.payment_status IN ('pending', 'paid')
  );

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
WHERE e.series = 'BSAK'
ON CONFLICT (event_id, starts_at) DO NOTHING;

-- +goose Down
DELETE FROM tournament_time_slots ts
WHERE ts.status IN ('open', 'held')
  AND NOT EXISTS (
      SELECT 1
      FROM tournament_registrations r
      WHERE r.time_slot_id = ts.id
        AND r.payment_status IN ('pending', 'paid')
  )
  AND (ts.ends_at - ts.starts_at) = interval '20 minutes';

INSERT INTO tournament_time_slots (id, event_id, starts_at, ends_at, status)
SELECT
    gen_random_uuid(),
    e.id,
    ((d::timestamp + make_interval(hours => h)) AT TIME ZONE 'America/Sao_Paulo'),
    ((d::timestamp + make_interval(hours => h + 1)) AT TIME ZONE 'America/Sao_Paulo'),
    'open'
FROM tournament_events e
CROSS JOIN LATERAL unnest(e.session_dates) AS d
CROSS JOIN generate_series(9, 19) AS h
WHERE e.series = 'BSAK'
ON CONFLICT (event_id, starts_at) DO NOTHING;
