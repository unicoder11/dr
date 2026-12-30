package tournaments

import (
	"context"
	"log"
	"strings"
	"time"

	"github.com/desafiosreais/dr/apps/api/internal/infra/resend"
	"github.com/google/uuid"
)

type WaitlistInput struct {
	UF       string
	FullName string
	Email    string
	Phone    string
	Source   string
}

type WaitlistEntry struct {
	ID        uuid.UUID `json:"id"`
	UF        string    `json:"uf"`
	FullName  string    `json:"full_name"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone"`
	Source    string    `json:"source"`
	CreatedAt time.Time `json:"created_at"`
}

// JoinWaitlist é idempotente por estado e e-mail; repetir só atualiza os dados.
func (s *Service) JoinWaitlist(ctx context.Context, in WaitlistInput) error {
	name, phone, email, err := s.validateLeanInput(RegistrationInput{
		FullName: in.FullName, Phone: in.Phone, Email: in.Email,
	})
	if err != nil {
		return err
	}
	if len(name) > 200 || len(phone) > 15 || len(email) > 254 {
		return ErrInvalidInput
	}
	ev, err := s.GetEvent(ctx, strings.TrimSpace(in.UF))
	if err != nil {
		return err
	}
	var isNew bool
	err = s.db.QueryRow(ctx, `
		INSERT INTO tournament_waitlist (id, series, uf, full_name, email, phone, source)
		VALUES ($1,$2,$3,$4,$5,$6,$7)
		ON CONFLICT (series, uf, email) DO UPDATE
		SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone, updated_at = now()
		RETURNING (xmax = 0)
	`, uuid.New(), ev.Series, ev.UF, name, email, phone, cleanSource(in.Source)).Scan(&isNew)
	if err != nil {
		return err
	}
	if !isNew || s.mailer == nil || !s.mailer.Enabled() {
		return nil
	}
	if err := s.mailer.SendAction(ctx, email, resend.Action{
		Subject: "Você está na lista de espera do BSAK",
		Name:    name,
		Lines: []string{
			"Seu lugar na lista de espera de " + ev.StageName + " está guardado.",
			"Avisaremos você assim que as datas e os locais da próxima temporada forem definidos. A lista não tem custo e não garante vaga.",
		},
		Button: "Ver o BSAK",
		URL:    s.siteURL + "/torneios/bsak/" + ev.UF,
		Footer: "Se não foi você, ignore este e-mail.",
	}); err != nil {
		log.Printf("waitlist email: %v", err)
	}
	return nil
}

func (s *Service) AdminWaitlist(ctx context.Context) ([]WaitlistEntry, error) {
	if s.db == nil {
		return nil, ErrNotFound
	}
	rows, err := s.db.Query(ctx, `
		SELECT id, uf, full_name, email, phone, source, created_at
		FROM tournament_waitlist ORDER BY created_at DESC LIMIT 5000
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]WaitlistEntry, 0)
	for rows.Next() {
		var e WaitlistEntry
		if err := rows.Scan(&e.ID, &e.UF, &e.FullName, &e.Email, &e.Phone, &e.Source, &e.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}
