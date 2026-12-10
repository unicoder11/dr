-- +goose Up
ALTER TABLE tournament_registrations
    ADD COLUMN IF NOT EXISTS callsign TEXT;

-- +goose Down
ALTER TABLE tournament_registrations
    DROP COLUMN IF EXISTS callsign;
