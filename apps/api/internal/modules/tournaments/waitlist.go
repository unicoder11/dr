package tournaments

import (
	"context"
	"strings"
	"time"

	"github.com/google/uuid"
)

type WaitlistInput struct {
	UF       string
	FullName string
	Email    string
	Phone    string
	CPF      string
	Source   string
}

type WaitlistEntry struct {
	ID        uuid.UUID `json:"id"`
	UF        string    `json:"uf"`
	FullName  string    `json:"full_name"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone"`
	CPF       string    `json:"cpf,omitempty"`
	Source    string    `json:"source"`
	CreatedAt time.Time `json:"created_at"`
}

// JoinWaitlist é idempotente por estado e CPF; repetir só atualiza os dados.
func (s *Service) JoinWaitlist(ctx context.Context, in WaitlistInput) error {
	name, phone, email, cpf, err := s.validateLeanInput(RegistrationInput{
		FullName: in.FullName, Phone: in.Phone, Email: in.Email, CPF: in.CPF,
	})
	if err != nil {
		return err
	}
	if len(name) > 200 || len(phone) > 15 {
		return ErrInvalidInput
	}
	ev, err := s.GetEvent(ctx, strings.TrimSpace(in.UF))
	if err != nil {
		return err
	}
	_, err = s.db.Exec(ctx, `
		INSERT INTO tournament_waitlist (id, series, uf, full_name, email, phone, cpf, source)
		VALUES ($1,$2,$3,$4,NULLIF($5,''),$6,$7,$8)
		ON CONFLICT (series, uf, cpf) WHERE cpf IS NOT NULL AND cpf <> ''
		DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone,
		              email = COALESCE(EXCLUDED.email, tournament_waitlist.email),
		              updated_at = now()
	`, uuid.New(), ev.Series, ev.UF, name, email, phone, cpf, cleanSource(in.Source))
	return err
}

func (s *Service) AdminWaitlist(ctx context.Context) ([]WaitlistEntry, error) {
	if s.db == nil {
		return nil, ErrNotFound
	}
	rows, err := s.db.Query(ctx, `
		SELECT id, uf, full_name, COALESCE(email, ''), phone, COALESCE(cpf, ''), source, created_at
		FROM tournament_waitlist ORDER BY created_at DESC LIMIT 5000
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]WaitlistEntry, 0)
	for rows.Next() {
		var e WaitlistEntry
		if err := rows.Scan(&e.ID, &e.UF, &e.FullName, &e.Email, &e.Phone, &e.CPF, &e.Source, &e.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}
