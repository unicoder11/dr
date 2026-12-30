-- +goose Up
-- A temporada é 2027: o seed usou 2026 por engano. Move etapas e turnos um ano,
-- mantendo inscrições e turnos já escolhidos.
UPDATE tournament_time_slots ts
SET starts_at = ((ts.starts_at AT TIME ZONE 'America/Sao_Paulo') + interval '1 year') AT TIME ZONE 'America/Sao_Paulo',
    ends_at = ((ts.ends_at AT TIME ZONE 'America/Sao_Paulo') + interval '1 year') AT TIME ZONE 'America/Sao_Paulo'
FROM tournament_events e
WHERE e.id = ts.event_id AND e.series = 'BSAK' AND e.season = '2026';

UPDATE tournament_events
SET season = '2027',
    slug = replace(slug, 'bsak-2026-', 'bsak-2027-'),
    session_dates = ARRAY(SELECT (d + interval '1 year')::date FROM unnest(session_dates) AS d ORDER BY d)
WHERE series = 'BSAK' AND season = '2026';

-- +goose Down
UPDATE tournament_time_slots ts
SET starts_at = ((ts.starts_at AT TIME ZONE 'America/Sao_Paulo') - interval '1 year') AT TIME ZONE 'America/Sao_Paulo',
    ends_at = ((ts.ends_at AT TIME ZONE 'America/Sao_Paulo') - interval '1 year') AT TIME ZONE 'America/Sao_Paulo'
FROM tournament_events e
WHERE e.id = ts.event_id AND e.series = 'BSAK' AND e.season = '2027';

UPDATE tournament_events
SET season = '2026',
    slug = replace(slug, 'bsak-2027-', 'bsak-2026-'),
    session_dates = ARRAY(SELECT (d - interval '1 year')::date FROM unnest(session_dates) AS d ORDER BY d)
WHERE series = 'BSAK' AND season = '2027';
