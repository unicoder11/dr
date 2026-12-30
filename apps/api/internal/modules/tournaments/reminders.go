package tournaments

import (
	"context"
	"log"
	"net/url"
	"time"

	"github.com/desafiosreais/dr/apps/api/internal/infra/resend"
	"github.com/google/uuid"
)

// RunReminders envia no máximo dois lembretes por inscrição pendente, até ctx acabar.
func (s *Service) RunReminders(ctx context.Context) {
	t := time.NewTicker(5 * time.Minute)
	defer t.Stop()
	for {
		if _, err := s.SendDueReminders(ctx); err != nil {
			log.Printf("checkout reminders: %v", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

func (s *Service) SendDueReminders(ctx context.Context) (int, error) {
	if s.db == nil || s.mailer == nil || !s.mailer.Enabled() {
		return 0, nil
	}
	// As janelas têm fim para que ligar o recurso não dispare e-mails a pendências antigas.
	first, err := s.sendReminders(ctx, "reminder_30m_at", "30 minutes", "24 hours",
		"Falta só o pagamento da sua inscrição no BSAK")
	if err != nil {
		return first, err
	}
	second, err := s.sendReminders(ctx, "reminder_24h_at", "24 hours", "72 hours",
		"Sua inscrição no BSAK ainda não foi paga")
	return first + second, err
}

// column, after e before são constantes deste arquivo, nunca entrada do usuário.
func (s *Service) sendReminders(ctx context.Context, column, after, before, subject string) (int, error) {
	// Marca antes de enviar: melhor perder um lembrete do que mandar repetido.
	rows, err := s.db.Query(ctx, `
		UPDATE tournament_registrations r SET `+column+` = now()
		FROM tournament_events e
		WHERE e.id = r.event_id
		  AND r.payment_status = 'pending' AND r.`+column+` IS NULL
		  AND r.created_at < now() - interval '`+after+`'
		  AND r.created_at > now() - interval '`+before+`'
		  AND e.status = 'open'
		  AND (now() AT TIME ZONE 'America/Sao_Paulo')::date <= (SELECT max(d) FROM unnest(e.session_dates) d)
		RETURNING r.id, COALESCE(r.full_name,''), COALESCE(r.email,''), e.uf, e.stage_name
	`)
	if err != nil {
		return 0, err
	}
	type due struct {
		id                     uuid.UUID
		name, email, uf, stage string
	}
	var list []due
	for rows.Next() {
		var d due
		if err := rows.Scan(&d.id, &d.name, &d.email, &d.uf, &d.stage); err != nil {
			rows.Close()
			return 0, err
		}
		list = append(list, d)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return 0, err
	}
	sent := 0
	for _, d := range list {
		if d.email == "" {
			continue
		}
		if err := s.mailer.SendAction(ctx, d.email, resend.Action{
			Subject: subject,
			Name:    d.name,
			Lines: []string{
				"Você começou a inscrição na etapa " + d.stage + ", mas o pagamento não foi concluído.",
				"A vaga só é confirmada depois do pagamento por Pix ou cartão.",
			},
			Button: "Concluir inscrição",
			URL:    s.siteURL + "/torneios/bsak/inscrever?uf=" + url.QueryEscape(d.uf),
			Footer: "Se desistiu, ignore este e-mail. Enviamos no máximo dois lembretes.",
		}); err != nil {
			log.Printf("checkout reminder %s: %v", d.id, err)
			continue
		}
		sent++
	}
	return sent, nil
}
