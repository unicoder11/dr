-- +goose Up
ALTER TABLE tournament_events
    ADD COLUMN IF NOT EXISTS session_dates DATE[] NOT NULL DEFAULT '{}';

UPDATE tournament_events SET fee_cents = 35000 WHERE series = 'BSAK';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-02-15'::date,'2026-02-16'::date,'2026-02-17'::date,'2026-02-18'::date,
    '2026-02-22'::date,'2026-02-23'::date,'2026-02-24'::date
]::date[] WHERE slug = 'bsak-2026-am';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-03-01'::date,'2026-03-02'::date,'2026-03-03'::date,'2026-03-04'::date,
    '2026-03-08'::date,'2026-03-09'::date,'2026-03-10'::date
]::date[] WHERE slug = 'bsak-2026-mt';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-03-15'::date,'2026-03-16'::date,'2026-03-17'::date,'2026-03-18'::date,
    '2026-03-22'::date,'2026-03-23'::date,'2026-03-24'::date
]::date[] WHERE slug = 'bsak-2026-pe';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-03-29'::date,'2026-03-30'::date,'2026-03-31'::date,
    '2026-04-05'::date,'2026-04-06'::date,'2026-04-07'::date,'2026-04-08'::date
]::date[] WHERE slug = 'bsak-2026-ba';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-04-12'::date,'2026-04-13'::date,'2026-04-14'::date,'2026-04-15'::date,
    '2026-04-19'::date,'2026-04-20'::date
]::date[] WHERE slug = 'bsak-2026-sc';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-04-26'::date,'2026-04-27'::date,'2026-04-28'::date,'2026-04-29'::date,
    '2026-05-03'::date,'2026-05-04'::date,'2026-05-05'::date,'2026-05-06'::date
]::date[] WHERE slug = 'bsak-2026-rs';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-05-10'::date,'2026-05-11'::date,'2026-05-12'::date,'2026-05-13'::date,
    '2026-05-17'::date,'2026-05-18'::date,'2026-05-19'::date
]::date[] WHERE slug = 'bsak-2026-pr';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-05-24'::date,'2026-05-25'::date,'2026-05-26'::date
]::date[] WHERE slug = 'bsak-2026-mg';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-05-24'::date,'2026-05-25'::date,'2026-05-26'::date,'2026-05-31'::date,
    '2026-06-01'::date,'2026-06-02'::date,'2026-06-03'::date,
    '2026-06-07'::date,'2026-06-08'::date,'2026-06-09'::date,'2026-06-10'::date
]::date[] WHERE slug = 'bsak-2026-sp';

UPDATE tournament_events SET session_dates = ARRAY[
    '2026-06-14'::date,'2026-06-15'::date,'2026-06-16'::date,'2026-06-17'::date,
    '2026-06-21'::date,'2026-06-22'::date,'2026-06-23'::date,'2026-06-24'::date
]::date[] WHERE slug = 'bsak-2026-rj';

CREATE TABLE IF NOT EXISTS tournament_time_slots (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES tournament_events(id) ON DELETE CASCADE,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT tournament_time_slots_range_check CHECK (ends_at > starts_at),
    CONSTRAINT tournament_time_slots_status_check CHECK (
        status IN ('open', 'held', 'booked')
    ),
    UNIQUE (event_id, starts_at)
);

CREATE INDEX IF NOT EXISTS tournament_time_slots_event_day_idx
    ON tournament_time_slots (event_id, starts_at);

CREATE INDEX IF NOT EXISTS tournament_time_slots_status_idx
    ON tournament_time_slots (event_id, status, starts_at);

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

ALTER TABLE tournament_registrations
    ADD COLUMN IF NOT EXISTS full_name TEXT,
    ADD COLUMN IF NOT EXISTS cpf TEXT,
    ADD COLUMN IF NOT EXISTS phone TEXT,
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS instagram TEXT,
    ADD COLUMN IF NOT EXISTS weight_kg NUMERIC(5,1),
    ADD COLUMN IF NOT EXISTS time_slot_id UUID REFERENCES tournament_time_slots(id);

ALTER TABLE tournament_registrations
    DROP CONSTRAINT IF EXISTS tournament_registrations_weight_check;
ALTER TABLE tournament_registrations
    ADD CONSTRAINT tournament_registrations_weight_check
    CHECK (weight_kg IS NULL OR weight_kg >= 60);

CREATE UNIQUE INDEX IF NOT EXISTS tournament_registrations_time_slot_uidx
    ON tournament_registrations (time_slot_id)
    WHERE time_slot_id IS NOT NULL AND payment_status = 'paid';

-- +goose Down
DROP INDEX IF EXISTS tournament_registrations_time_slot_uidx;
ALTER TABLE tournament_registrations
    DROP CONSTRAINT IF EXISTS tournament_registrations_weight_check;
ALTER TABLE tournament_registrations
    DROP COLUMN IF EXISTS full_name,
    DROP COLUMN IF EXISTS cpf,
    DROP COLUMN IF EXISTS phone,
    DROP COLUMN IF EXISTS email,
    DROP COLUMN IF EXISTS instagram,
    DROP COLUMN IF EXISTS weight_kg,
    DROP COLUMN IF EXISTS time_slot_id;
DROP TABLE IF EXISTS tournament_time_slots;
ALTER TABLE tournament_events DROP COLUMN IF EXISTS session_dates;
UPDATE tournament_events SET fee_cents = 25000 WHERE series = 'BSAK';
