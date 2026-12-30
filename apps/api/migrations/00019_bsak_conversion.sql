-- +goose Up
-- Lista de espera, acesso por link de e-mail e pagamento real (Mercado Pago) nas inscrições.

CREATE TABLE tournament_waitlist (
    id UUID PRIMARY KEY,
    series TEXT NOT NULL,
    uf TEXT NOT NULL,
    full_name TEXT NOT NULL,
    email CITEXT NOT NULL,
    phone TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (series, uf, email)
);

CREATE TABLE login_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX login_tokens_user_idx ON login_tokens (user_id, created_at DESC);

ALTER TABLE tournament_registrations
    ADD COLUMN IF NOT EXISTS mp_preference_id TEXT,
    ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS reminder_30m_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS reminder_24h_at TIMESTAMPTZ;

ALTER TABLE tournament_registrations
    DROP CONSTRAINT IF EXISTS tournament_registrations_method_check;
ALTER TABLE tournament_registrations
    ADD CONSTRAINT tournament_registrations_method_check
    CHECK (method IN ('pix', 'card', 'waived', 'mercadopago'));

-- +goose Down
UPDATE tournament_registrations SET method = 'card' WHERE method = 'mercadopago';
ALTER TABLE tournament_registrations
    DROP CONSTRAINT IF EXISTS tournament_registrations_method_check;
ALTER TABLE tournament_registrations
    ADD CONSTRAINT tournament_registrations_method_check
    CHECK (method IN ('pix', 'card', 'waived'));
ALTER TABLE tournament_registrations
    DROP COLUMN IF EXISTS mp_preference_id,
    DROP COLUMN IF EXISTS source,
    DROP COLUMN IF EXISTS reminder_30m_at,
    DROP COLUMN IF EXISTS reminder_24h_at;
DROP TABLE IF EXISTS login_tokens;
DROP TABLE IF EXISTS tournament_waitlist;
