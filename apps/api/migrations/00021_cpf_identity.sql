-- +goose Up
-- Identidade pública por CPF + telefone. E-mail deixa de ser obrigatório.

ALTER TABLE users
    ALTER COLUMN email DROP NOT NULL;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS cpf TEXT,
    ADD COLUMN IF NOT EXISTS phone TEXT;

UPDATE users u
SET
    cpf = sub.cpf,
    phone = COALESCE(NULLIF(u.phone, ''), sub.phone)
FROM (
    SELECT DISTINCT ON (user_id)
        user_id,
        regexp_replace(cpf, '\D', '', 'g') AS cpf,
        regexp_replace(COALESCE(phone, ''), '\D', '', 'g') AS phone
    FROM tournament_registrations
    WHERE cpf IS NOT NULL
      AND length(regexp_replace(cpf, '\D', '', 'g')) = 11
    ORDER BY user_id, created_at DESC
) sub
WHERE u.id = sub.user_id
  AND (u.cpf IS NULL OR u.cpf = '');

CREATE UNIQUE INDEX IF NOT EXISTS users_cpf_uidx
    ON users (cpf)
    WHERE cpf IS NOT NULL AND cpf <> '';

ALTER TABLE tournament_waitlist
    ALTER COLUMN email DROP NOT NULL;

ALTER TABLE tournament_waitlist
    ADD COLUMN IF NOT EXISTS cpf TEXT;

ALTER TABLE tournament_waitlist
    DROP CONSTRAINT IF EXISTS tournament_waitlist_series_uf_email_key;

CREATE UNIQUE INDEX IF NOT EXISTS tournament_waitlist_series_uf_cpf_uidx
    ON tournament_waitlist (series, uf, cpf)
    WHERE cpf IS NOT NULL AND cpf <> '';

CREATE UNIQUE INDEX IF NOT EXISTS tournament_waitlist_series_uf_email_uidx
    ON tournament_waitlist (series, uf, email)
    WHERE email IS NOT NULL AND email <> '';

-- +goose Down
DROP INDEX IF EXISTS tournament_waitlist_series_uf_email_uidx;
DROP INDEX IF EXISTS tournament_waitlist_series_uf_cpf_uidx;
ALTER TABLE tournament_waitlist DROP COLUMN IF EXISTS cpf;
UPDATE tournament_waitlist SET email = '' WHERE email IS NULL;
ALTER TABLE tournament_waitlist ALTER COLUMN email SET NOT NULL;
ALTER TABLE tournament_waitlist
    ADD CONSTRAINT tournament_waitlist_series_uf_email_key UNIQUE (series, uf, email);
DROP INDEX IF EXISTS users_cpf_uidx;
ALTER TABLE users DROP COLUMN IF EXISTS phone;
ALTER TABLE users DROP COLUMN IF EXISTS cpf;
UPDATE users SET email = ('piloto-' || id::text || '@invalid.local') WHERE email IS NULL;
ALTER TABLE users ALTER COLUMN email SET NOT NULL;
