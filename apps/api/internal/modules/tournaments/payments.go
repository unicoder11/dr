package tournaments

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/desafiosreais/dr/apps/api/internal/infra/mercadopago"
	"github.com/desafiosreais/dr/apps/api/internal/infra/resend"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// PaymentRefPrefix marca a external_reference das inscrições no Mercado Pago.
const PaymentRefPrefix = "tournament:"

// checkoutTTL cobre o lembrete de 24 h sem deixar links antigos pagáveis.
const checkoutTTL = 48 * time.Hour

func saoPaulo() *time.Location {
	loc, err := time.LoadLocation("America/Sao_Paulo")
	if err != nil {
		return time.FixedZone("BRT", -3*60*60)
	}
	return loc
}

func salesOpen(status string, sessionDates []string, now time.Time) bool {
	if status != "open" || len(sessionDates) == 0 {
		return false
	}
	last := sessionDates[0]
	for _, d := range sessionDates[1:] {
		if d > last {
			last = d
		}
	}
	return last >= now.In(saoPaulo()).Format("2006-01-02")
}

func cleanSource(s string) string {
	r := []rune(strings.TrimSpace(s))
	if len(r) > 200 {
		r = r[:200]
	}
	return string(r)
}

func (s *Service) createCheckout(ctx context.Context, ev Event, reg Registration) (string, error) {
	grid := s.siteURL + "/torneios/bsak/grid/" + reg.ID.String()
	pref, err := s.mp.CreatePreference(ctx, mercadopago.PreferenceRequest{
		Items: []mercadopago.PreferenceItem{{
			Title:     fmt.Sprintf("Inscrição BSAK %s · %s", ev.Season, ev.StageName),
			Quantity:  1,
			Currency:  "BRL",
			UnitPrice: float64(reg.FeeCents) / 100,
		}},
		ExternalReference: PaymentRefPrefix + reg.ID.String(),
		NotificationURL:   s.publicURL + "/api/v1/webhooks/mercadopago",
		BackURLs: map[string]string{
			"success": grid + "?payment=success",
			"pending": grid + "?payment=pending",
			"failure": s.siteURL + "/torneios/bsak/inscrever?uf=" + url.QueryEscape(ev.UF) + "&payment=failure",
		},
		AutoReturn: "approved",
		Payer:      payerOf(reg),
		// Boleto compensa em dias e deixaria a vaga em aberto.
		PaymentMethods: &mercadopago.PaymentMethods{
			ExcludedPaymentTypes: []mercadopago.PaymentType{{ID: "ticket"}},
		},
		Expires:          true,
		ExpirationDateTo: time.Now().Add(checkoutTTL).In(saoPaulo()).Format("2006-01-02T15:04:05.000-07:00"),
	})
	if err != nil {
		return "", err
	}
	if pref.InitPoint == "" {
		return "", errors.New("mercadopago preference without init_point")
	}
	if _, err := s.db.Exec(ctx, `
		UPDATE tournament_registrations SET mp_preference_id = $2 WHERE id = $1
	`, reg.ID, pref.ID); err != nil {
		return "", err
	}
	return pref.InitPoint, nil
}

// ConfirmPay consulta o provedor; nunca confia no navegador para marcar como pago.
func (s *Service) ConfirmPay(ctx context.Context, actor IdentityActor, registrationID uuid.UUID, paymentID string) (Registration, error) {
	reg, err := s.GetMine(ctx, actor.ID, registrationID)
	if err != nil {
		return Registration{}, err
	}
	if reg.PaymentStatus == "paid" {
		return reg, nil
	}
	if s.mp != nil && s.mp.Enabled() {
		if _, err := strconv.ParseInt(paymentID, 10, 64); err != nil {
			return Registration{}, ErrPaymentPending
		}
		pay, raw, err := s.mp.GetPayment(ctx, paymentID)
		if err != nil {
			log.Printf("tournament payment %s: %v", paymentID, err)
			return Registration{}, ErrPaymentPending
		}
		if pay.ExternalReference != PaymentRefPrefix+registrationID.String() {
			return Registration{}, ErrInvalidInput
		}
		if err := s.HandlePayment(ctx, pay, raw); err != nil {
			return Registration{}, err
		}
	} else if s.allowMock {
		if err := s.markPaid(ctx, registrationID, "mercadopago", "mock-"+registrationID.String(), json.RawMessage(`{"mock":true}`)); err != nil {
			return Registration{}, err
		}
	} else {
		return Registration{}, ErrPaymentsUnavailable
	}
	reg, err = s.GetMine(ctx, actor.ID, registrationID)
	if err != nil {
		return Registration{}, err
	}
	if reg.PaymentStatus != "paid" {
		return Registration{}, ErrPaymentPending
	}
	return reg, nil
}

// HandlePayment aplica um pagamento já lido da API do Mercado Pago. É idempotente.
func (s *Service) HandlePayment(ctx context.Context, pay mercadopago.Payment, raw json.RawMessage) error {
	id, err := uuid.Parse(strings.TrimPrefix(pay.ExternalReference, PaymentRefPrefix))
	if err != nil {
		return ErrInvalidInput
	}
	providerID := strconv.FormatInt(pay.ID, 10)
	switch pay.Status {
	case "approved":
		var fee int
		err := s.db.QueryRow(ctx, `SELECT fee_cents FROM tournament_registrations WHERE id = $1`, id).Scan(&fee)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		if pay.CurrencyID != "BRL" || int(math.Round(pay.TransactionAmount*100)) < fee {
			log.Printf("tournament payment %s below fee: %.2f %s", providerID, pay.TransactionAmount, pay.CurrencyID)
			return ErrInvalidInput
		}
		return s.markPaid(ctx, id, methodOf(pay), providerID, raw)
	case "refunded", "charged_back":
		return s.markRefunded(ctx, id, providerID, raw)
	}
	return nil
}

func methodOf(pay mercadopago.Payment) string {
	switch {
	case pay.PaymentMethodID == "pix":
		return "pix"
	case pay.PaymentTypeID == "credit_card", pay.PaymentTypeID == "debit_card", pay.PaymentTypeID == "prepaid_card":
		return "card"
	}
	return "mercadopago"
}

func (s *Service) markPaid(ctx context.Context, id uuid.UUID, method, providerID string, raw json.RawMessage) error {
	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	var userID, eventID uuid.UUID
	var status string
	var current *string
	err = tx.QueryRow(ctx, `
		SELECT user_id, event_id, payment_status, provider_payment_id
		FROM tournament_registrations WHERE id = $1 FOR UPDATE
	`, id).Scan(&userID, &eventID, &status, &current)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	action := "tournament_register_pay"
	if status == "paid" || status == "refunded" {
		if current != nil && *current == providerID {
			return nil
		}
	}
	if status == "paid" {
		// Segundo pagamento da mesma inscrição: registrar para reembolso manual.
		action = "tournament_duplicate_payment"
		log.Printf("tournament registration %s: duplicate payment %s", id, providerID)
	} else if _, err := tx.Exec(ctx, `
		UPDATE tournament_registrations
		SET method = $2, payment_status = 'paid', provider_payment_id = $3,
		    raw_payload = $4::jsonb, paid_at = now()
		WHERE id = $1
	`, id, method, providerID, []byte(raw)); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, payload)
		VALUES ($1,$2,$3,'tournament_event',$4,
		        jsonb_build_object('method',$5::text,'provider_payment_id',$6::text,'registration_id',$7::text))
	`, uuid.New(), userID, action, eventID.String(), method, providerID, id.String()); err != nil {
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	if status != "paid" {
		s.sendPaidEmail(ctx, id)
	}
	return nil
}

func (s *Service) markRefunded(ctx context.Context, id uuid.UUID, providerID string, raw json.RawMessage) error {
	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var slot *uuid.UUID
	// O id precisa bater: o reembolso de um pagamento duplicado não derruba a vaga.
	err = tx.QueryRow(ctx, `
		SELECT time_slot_id FROM tournament_registrations
		WHERE id = $1 AND payment_status = 'paid' AND provider_payment_id = $2
		FOR UPDATE
	`, id, providerID).Scan(&slot)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
		UPDATE tournament_registrations
		SET payment_status = 'refunded', time_slot_id = NULL, raw_payload = $2::jsonb
		WHERE id = $1
	`, id, []byte(raw)); err != nil {
		return err
	}
	if slot != nil {
		if _, err := tx.Exec(ctx, `UPDATE tournament_time_slots SET status = 'open' WHERE id = $1`, *slot); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

func (s *Service) sendPaidEmail(ctx context.Context, id uuid.UUID) {
	if s.mailer == nil || !s.mailer.Enabled() {
		return
	}
	reg, err := s.getRegistration(ctx, id)
	if err != nil || reg.Email == "" {
		return
	}
	msg := resend.Action{
		Subject: "Inscrição confirmada · BSAK " + reg.EventStageName,
		Name:    reg.FullName,
		Lines: []string{
			fmt.Sprintf("Recebemos seu pagamento. Sua inscrição na etapa %s (%s) está confirmada.", reg.EventStageName, reg.EventDatesLabel),
			"Falta um passo: escolher o horário da prova.",
		},
		Button: "Escolher meu horário",
		URL:    s.siteURL + "/torneios/bsak/grid/" + reg.ID.String(),
		Footer: "Se pedir acesso, entre com o CPF e o telefone da inscrição.",
	}
	if err := s.mailer.SendAction(ctx, reg.Email, msg); err != nil {
		log.Printf("tournament paid email: %v", err)
	}
}

func payerOf(reg Registration) *mercadopago.Payer {
	p := &mercadopago.Payer{Name: reg.FullName}
	if reg.Email != "" {
		p.Email = reg.Email
	}
	return p
}
