package identity

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/desafiosreais/dr/apps/api/internal/auth"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

const (
	loginTokenTTL      = 30 * time.Minute
	loginTokenMaxPer15 = 3
)

// CreateLoginToken gera um link de uso único. Devolve ErrNotFound se não houver
// conta ativa ou se o limite de pedidos foi atingido; quem chama não deve expor isso.
func (s *Service) CreateLoginToken(ctx context.Context, email string) (token string, user User, err error) {
	var id uuid.UUID
	err = s.db.QueryRow(ctx, `
		SELECT u.id FROM users u
		WHERE u.email = $1 AND u.status = 'active'
		  AND (SELECT COUNT(*) FROM login_tokens t
		       WHERE t.user_id = u.id AND t.created_at > now() - interval '15 minutes') < $2
	`, strings.ToLower(strings.TrimSpace(email)), loginTokenMaxPer15).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", User{}, ErrNotFound
	}
	if err != nil {
		return "", User{}, err
	}
	token, hash, err := auth.NewSessionToken()
	if err != nil {
		return "", User{}, err
	}
	if _, err = s.db.Exec(ctx, `
		INSERT INTO login_tokens (id, user_id, token_hash, expires_at) VALUES ($1,$2,$3,$4)
	`, uuid.New(), id, hash, time.Now().UTC().Add(loginTokenTTL)); err != nil {
		return "", User{}, err
	}
	user, err = s.GetUser(ctx, id)
	return token, user, err
}

// LoginWithToken consome o link e abre uma sessão.
func (s *Service) LoginWithToken(ctx context.Context, token, userAgent, ip string) (session string, user User, err error) {
	var id uuid.UUID
	err = s.db.QueryRow(ctx, `
		UPDATE login_tokens t SET used_at = now()
		FROM users u
		WHERE t.token_hash = $1 AND t.used_at IS NULL AND t.expires_at > now()
		  AND u.id = t.user_id AND u.status = 'active'
		RETURNING t.user_id
	`, auth.HashToken(token)).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", User{}, ErrInvalidCredentials
	}
	if err != nil {
		return "", User{}, err
	}
	// Abrir o link prova a posse do e-mail.
	if _, err = s.db.Exec(ctx, `
		UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $1
	`, id); err != nil {
		return "", User{}, err
	}
	session, err = s.openSession(ctx, id, userAgent, ip)
	if err != nil {
		return "", User{}, err
	}
	user, err = s.GetUser(ctx, id)
	return session, user, err
}

func (s *Service) openSession(ctx context.Context, id uuid.UUID, userAgent, ip string) (string, error) {
	token, hash, err := auth.NewSessionToken()
	if err != nil {
		return "", err
	}
	_, err = s.db.Exec(ctx, `
		INSERT INTO sessions (id, user_id, token_hash, expires_at, user_agent, ip)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, uuid.New(), id, hash, time.Now().UTC().Add(30*24*time.Hour), userAgent, ip)
	return token, err
}
