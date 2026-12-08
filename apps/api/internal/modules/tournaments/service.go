package tournaments

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound       = errors.New("not_found")
	ErrInvalidInput   = errors.New("invalid_input")
	ErrAlreadyPaid    = errors.New("already_registered")
	ErrEventClosed    = errors.New("event_closed")
	ErrUnauthorized   = errors.New("unauthorized")
)

type Service struct {
	db *pgxpool.Pool
}

func NewService(db *pgxpool.Pool) *Service {
	return &Service{db: db}
}

type IdentityActor struct {
	ID    uuid.UUID
	Roles []string
}

func Actor(id uuid.UUID, roles []string) IdentityActor {
	return IdentityActor{ID: id, Roles: roles}
}

type Event struct {
	ID          uuid.UUID `json:"id"`
	Series      string    `json:"series"`
	Season      string    `json:"season"`
	Slug        string    `json:"slug"`
	UF          string    `json:"uf"`
	StageName   string    `json:"stage_name"`
	DatesLabel  string    `json:"dates_label"`
	DatesShort  string    `json:"dates_short"`
	MonthCode   string    `json:"month_code"`
	Slots       int       `json:"slots"`
	FeeCents    int       `json:"fee_cents"`
	Status      string    `json:"status"`
	SortOrder   int       `json:"sort_order"`
	PaidCount   int       `json:"paid_count"`
}

type Registration struct {
	ID                 uuid.UUID  `json:"id"`
	EventID            uuid.UUID  `json:"event_id"`
	UserID             uuid.UUID  `json:"user_id"`
	FeeCents           int        `json:"fee_cents"`
	Currency           string     `json:"currency"`
	Method             string     `json:"method"`
	PaymentStatus      string     `json:"payment_status"`
	ProviderPaymentID  *string    `json:"provider_payment_id,omitempty"`
	CreatedAt          time.Time  `json:"created_at"`
	PaidAt             *time.Time `json:"paid_at,omitempty"`
	EventSlug          string     `json:"event_slug,omitempty"`
	EventUF            string     `json:"event_uf,omitempty"`
	EventStageName     string     `json:"event_stage_name,omitempty"`
	EventDatesLabel    string     `json:"event_dates_label,omitempty"`
	UserEmail          string     `json:"user_email,omitempty"`
	UserDisplayName    string     `json:"user_display_name,omitempty"`
	Username           string     `json:"username,omitempty"`
}

func (s *Service) ListEvents(ctx context.Context, series string) ([]Event, error) {
	if s.db == nil {
		return nil, ErrNotFound
	}
	if series == "" {
		series = "BSAK"
	}
	rows, err := s.db.Query(ctx, `
		SELECT e.id, e.series, e.season, e.slug, e.uf, e.stage_name, e.dates_label, e.dates_short,
		       e.month_code, e.slots, e.fee_cents, e.status, e.sort_order,
		       COALESCE((
		         SELECT COUNT(*)::int FROM tournament_registrations r
		         WHERE r.event_id = e.id AND r.payment_status = 'paid'
		       ), 0)
		FROM tournament_events e
		WHERE e.series = $1
		ORDER BY e.sort_order ASC
	`, series)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Event, 0)
	for rows.Next() {
		var e Event
		if err := rows.Scan(
			&e.ID, &e.Series, &e.Season, &e.Slug, &e.UF, &e.StageName, &e.DatesLabel, &e.DatesShort,
			&e.MonthCode, &e.Slots, &e.FeeCents, &e.Status, &e.SortOrder, &e.PaidCount,
		); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

func (s *Service) GetEvent(ctx context.Context, idOrSlugOrUF string) (Event, error) {
	if s.db == nil {
		return Event{}, ErrNotFound
	}
	key := strings.TrimSpace(idOrSlugOrUF)
	if key == "" {
		return Event{}, ErrInvalidInput
	}

	var e Event
	err := s.db.QueryRow(ctx, `
		SELECT e.id, e.series, e.season, e.slug, e.uf, e.stage_name, e.dates_label, e.dates_short,
		       e.month_code, e.slots, e.fee_cents, e.status, e.sort_order,
		       COALESCE((
		         SELECT COUNT(*)::int FROM tournament_registrations r
		         WHERE r.event_id = e.id AND r.payment_status = 'paid'
		       ), 0)
		FROM tournament_events e
		WHERE e.slug = $1
		   OR e.uf = UPPER($1)
		   OR e.id::text = $1
		ORDER BY e.sort_order ASC
		LIMIT 1
	`, key).Scan(
		&e.ID, &e.Series, &e.Season, &e.Slug, &e.UF, &e.StageName, &e.DatesLabel, &e.DatesShort,
		&e.MonthCode, &e.Slots, &e.FeeCents, &e.Status, &e.SortOrder, &e.PaidCount,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Event{}, ErrNotFound
	}
	if err != nil {
		return Event{}, err
	}
	return e, nil
}

func (s *Service) RegisterAndPay(ctx context.Context, actor IdentityActor, idOrSlugOrUF, method, last4 string) (Registration, error) {
	if method != "pix" && method != "card" {
		return Registration{}, ErrInvalidInput
	}
	ev, err := s.GetEvent(ctx, idOrSlugOrUF)
	if err != nil {
		return Registration{}, err
	}
	if ev.Status == "closed" {
		return Registration{}, ErrEventClosed
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return Registration{}, err
	}
	defer tx.Rollback(ctx)

	var existingID uuid.UUID
	var existingStatus string
	err = tx.QueryRow(ctx, `
		SELECT id, payment_status FROM tournament_registrations
		WHERE event_id = $1 AND user_id = $2
		FOR UPDATE
	`, ev.ID, actor.ID).Scan(&existingID, &existingStatus)
	if err == nil && existingStatus == "paid" {
		return Registration{}, ErrAlreadyPaid
	}
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return Registration{}, err
	}

	payload := map[string]string{"method": method, "kind": "tournament_entry", "uf": ev.UF}
	if last4 != "" {
		payload["last4"] = last4
	}
	raw, _ := json.Marshal(payload)
	paymentID := fmt.Sprintf("tour-%s-%s-%d", method, actor.ID.String(), time.Now().UnixNano())
	now := time.Now().UTC()
	regID := uuid.New()
	if existingID != uuid.Nil {
		regID = existingID
		_, err = tx.Exec(ctx, `
			UPDATE tournament_registrations
			SET fee_cents = $2, method = $3, payment_status = 'paid',
			    provider_payment_id = $4, raw_payload = $5::jsonb, paid_at = $6
			WHERE id = $1
		`, regID, ev.FeeCents, method, paymentID, raw, now)
	} else {
		_, err = tx.Exec(ctx, `
			INSERT INTO tournament_registrations (
				id, event_id, user_id, fee_cents, currency, method, payment_status, provider_payment_id, raw_payload, paid_at
			) VALUES ($1,$2,$3,$4,'BRL',$5,'paid',$6,$7::jsonb,$8)
		`, regID, ev.ID, actor.ID, ev.FeeCents, method, paymentID, raw, now)
	}
	if err != nil {
		return Registration{}, err
	}

	_, _ = tx.Exec(ctx, `
		INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, payload)
		VALUES ($1,$2,'tournament_register_pay','tournament_event',$3,
		        jsonb_build_object('method',$4::text,'amount_cents',$5::int,'uf',$6::text,'user_id',$7::text))
	`, uuid.New(), actor.ID, ev.ID.String(), method, ev.FeeCents, ev.UF, actor.ID.String())

	if err := tx.Commit(ctx); err != nil {
		return Registration{}, err
	}

	return s.getRegistration(ctx, regID)
}

func (s *Service) ListMine(ctx context.Context, userID uuid.UUID) ([]Registration, error) {
	if s.db == nil {
		return nil, ErrNotFound
	}
	rows, err := s.db.Query(ctx, `
		SELECT r.id, r.event_id, r.user_id, r.fee_cents, r.currency, r.method, r.payment_status,
		       r.provider_payment_id, r.created_at, r.paid_at,
		       e.slug, e.uf, e.stage_name, e.dates_label
		FROM tournament_registrations r
		JOIN tournament_events e ON e.id = r.event_id
		WHERE r.user_id = $1
		ORDER BY r.created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Registration, 0)
	for rows.Next() {
		var r Registration
		if err := rows.Scan(
			&r.ID, &r.EventID, &r.UserID, &r.FeeCents, &r.Currency, &r.Method, &r.PaymentStatus,
			&r.ProviderPaymentID, &r.CreatedAt, &r.PaidAt,
			&r.EventSlug, &r.EventUF, &r.EventStageName, &r.EventDatesLabel,
		); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *Service) AdminList(ctx context.Context, uf string) ([]Registration, error) {
	if s.db == nil {
		return nil, ErrNotFound
	}
	uf = strings.ToUpper(strings.TrimSpace(uf))
	rows, err := s.db.Query(ctx, `
		SELECT r.id, r.event_id, r.user_id, r.fee_cents, r.currency, r.method, r.payment_status,
		       r.provider_payment_id, r.created_at, r.paid_at,
		       e.slug, e.uf, e.stage_name, e.dates_label,
		       u.email, u.display_name, u.username
		FROM tournament_registrations r
		JOIN tournament_events e ON e.id = r.event_id
		JOIN users u ON u.id = r.user_id
		WHERE ($1 = '' OR e.uf = $1)
		ORDER BY r.created_at DESC
		LIMIT 500
	`, uf)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Registration, 0)
	for rows.Next() {
		var r Registration
		if err := rows.Scan(
			&r.ID, &r.EventID, &r.UserID, &r.FeeCents, &r.Currency, &r.Method, &r.PaymentStatus,
			&r.ProviderPaymentID, &r.CreatedAt, &r.PaidAt,
			&r.EventSlug, &r.EventUF, &r.EventStageName, &r.EventDatesLabel,
			&r.UserEmail, &r.UserDisplayName, &r.Username,
		); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *Service) getRegistration(ctx context.Context, id uuid.UUID) (Registration, error) {
	var r Registration
	err := s.db.QueryRow(ctx, `
		SELECT r.id, r.event_id, r.user_id, r.fee_cents, r.currency, r.method, r.payment_status,
		       r.provider_payment_id, r.created_at, r.paid_at,
		       e.slug, e.uf, e.stage_name, e.dates_label
		FROM tournament_registrations r
		JOIN tournament_events e ON e.id = r.event_id
		WHERE r.id = $1
	`, id).Scan(
		&r.ID, &r.EventID, &r.UserID, &r.FeeCents, &r.Currency, &r.Method, &r.PaymentStatus,
		&r.ProviderPaymentID, &r.CreatedAt, &r.PaidAt,
		&r.EventSlug, &r.EventUF, &r.EventStageName, &r.EventDatesLabel,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Registration{}, ErrNotFound
	}
	if err != nil {
		return Registration{}, err
	}
	return r, nil
}
