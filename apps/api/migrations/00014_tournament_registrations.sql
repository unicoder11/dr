-- +goose Up
CREATE TABLE tournament_events (
    id UUID PRIMARY KEY,
    series TEXT NOT NULL,
    season TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    uf TEXT NOT NULL,
    stage_name TEXT NOT NULL,
    dates_label TEXT NOT NULL,
    dates_short TEXT NOT NULL,
    month_code TEXT NOT NULL,
    slots INT NOT NULL CHECK (slots > 0),
    fee_cents INT NOT NULL CHECK (fee_cents >= 0),
    status TEXT NOT NULL DEFAULT 'open',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT tournament_events_status_check CHECK (
        status IN ('upcoming', 'open', 'closed')
    ),
    UNIQUE (series, season, uf)
);

CREATE INDEX tournament_events_series_idx
    ON tournament_events (series, season, sort_order);

CREATE TABLE tournament_registrations (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES tournament_events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    fee_cents INT NOT NULL CHECK (fee_cents >= 0),
    currency TEXT NOT NULL DEFAULT 'BRL',
    method TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'pending',
    provider_payment_id TEXT,
    raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    paid_at TIMESTAMPTZ,
    CONSTRAINT tournament_registrations_method_check CHECK (
        method IN ('pix', 'card', 'waived')
    ),
    CONSTRAINT tournament_registrations_status_check CHECK (
        payment_status IN ('pending', 'paid', 'failed', 'refunded')
    ),
    UNIQUE (event_id, user_id)
);

CREATE INDEX tournament_registrations_user_idx
    ON tournament_registrations (user_id, created_at DESC);

CREATE INDEX tournament_registrations_event_idx
    ON tournament_registrations (event_id, payment_status);

INSERT INTO tournament_events (
    id, series, season, slug, uf, stage_name, dates_label, dates_short,
    month_code, slots, fee_cents, status, sort_order
) VALUES
    ('a1000000-0000-4000-8000-000000000001', 'BSAK', '2026', 'bsak-2026-am', 'AM', 'Amazonas', '15–18 e 22–24 FEV', '15 a 24 FEV', 'FEV', 2, 25000, 'open', 1),
    ('a1000000-0000-4000-8000-000000000002', 'BSAK', '2026', 'bsak-2026-mt', 'MT', 'Mato Grosso', '1–4 e 8–10 MAR', '1 a 10 MAR', 'MAR', 2, 25000, 'open', 2),
    ('a1000000-0000-4000-8000-000000000003', 'BSAK', '2026', 'bsak-2026-pe', 'PE', 'Pernambuco', '15–18 e 22–24 MAR', '15 a 24 MAR', 'MAR', 2, 25000, 'open', 3),
    ('a1000000-0000-4000-8000-000000000004', 'BSAK', '2026', 'bsak-2026-ba', 'BA', 'Bahia', '29–31 MAR e 5–8 ABR', '29 MAR a 8 ABR', 'MAR', 2, 25000, 'open', 4),
    ('a1000000-0000-4000-8000-000000000005', 'BSAK', '2026', 'bsak-2026-sc', 'SC', 'Santa Catarina', '12–15 e 19–20 ABR', '12 a 20 ABR', 'ABR', 2, 25000, 'open', 5),
    ('a1000000-0000-4000-8000-000000000006', 'BSAK', '2026', 'bsak-2026-rs', 'RS', 'Rio Grande do Sul', '26–29 ABR e 3–6 MAI', '26 ABR a 6 MAI', 'ABR', 2, 25000, 'open', 6),
    ('a1000000-0000-4000-8000-000000000007', 'BSAK', '2026', 'bsak-2026-pr', 'PR', 'Paraná', '10–13 e 17–19 MAI', '10 a 19 MAI', 'MAI', 3, 25000, 'open', 7),
    ('a1000000-0000-4000-8000-000000000008', 'BSAK', '2026', 'bsak-2026-mg', 'MG', 'Minas Gerais', '24 / 25 / 26 MAI', '24 a 26 MAI', 'MAI', 5, 25000, 'open', 8),
    ('a1000000-0000-4000-8000-000000000009', 'BSAK', '2026', 'bsak-2026-sp', 'SP', 'São Paulo', '24–26 · 31 MAI e 1–3 · 7–10 JUN', '24 MAI a 10 JUN', 'MAI', 30, 25000, 'open', 9),
    ('a1000000-0000-4000-8000-00000000000a', 'BSAK', '2026', 'bsak-2026-rj', 'RJ', 'Rio de Janeiro', '14–17 e 21–24 JUN', '14 a 24 JUN', 'JUN', 10, 25000, 'open', 10);

-- +goose Down
DROP TABLE IF EXISTS tournament_registrations;
DROP TABLE IF EXISTS tournament_events;
