package tournaments

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"time"
	"unicode"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound     = errors.New("not_found")
	ErrInvalidInput = errors.New("invalid_input")
	ErrAlreadyPaid  = errors.New("already_registered")
	ErrEventClosed  = errors.New("event_closed")
	ErrUnauthorized = errors.New("unauthorized")
	ErrSlotTaken    = errors.New("slot_taken")
	ErrWeightLow    = errors.New("weight_too_low")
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
	ID           uuid.UUID `json:"id"`
	Series       string    `json:"series"`
	Season       string    `json:"season"`
	Slug         string    `json:"slug"`
	UF           string    `json:"uf"`
	StageName    string    `json:"stage_name"`
	DatesLabel   string    `json:"dates_label"`
	DatesShort   string    `json:"dates_short"`
	MonthCode    string    `json:"month_code"`
	Slots        int       `json:"slots"`
	FeeCents     int       `json:"fee_cents"`
	Status       string    `json:"status"`
	SortOrder    int       `json:"sort_order"`
	PaidCount    int       `json:"paid_count"`
	SessionDates []string  `json:"session_dates"`
}

type TimeSlot struct {
	ID       uuid.UUID `json:"id"`
	EventID  uuid.UUID `json:"event_id"`
	StartsAt time.Time `json:"starts_at"`
	EndsAt   time.Time `json:"ends_at"`
	Status   string    `json:"status"`
	Label    string    `json:"label"`
}

type RegistrationInput struct {
	Method     string
	Last4      string
	FullName   string
	CPF        string
	Phone      string
	Email      string
	Instagram  string
	WeightKG   float64
	TimeSlotID uuid.UUID
}

type Registration struct {
	ID                uuid.UUID  `json:"id"`
	EventID           uuid.UUID  `json:"event_id"`
	UserID            uuid.UUID  `json:"user_id"`
	FeeCents          int        `json:"fee_cents"`
	Currency          string     `json:"currency"`
	Method            string     `json:"method"`
	PaymentStatus     string     `json:"payment_status"`
	ProviderPaymentID *string    `json:"provider_payment_id,omitempty"`
	CreatedAt         time.Time  `json:"created_at"`
	PaidAt            *time.Time `json:"paid_at,omitempty"`
	FullName          string     `json:"full_name,omitempty"`
	CPF               string     `json:"cpf,omitempty"`
	Phone             string     `json:"phone,omitempty"`
	Email             string     `json:"email,omitempty"`
	Instagram         string     `json:"instagram,omitempty"`
	WeightKG          *float64   `json:"weight_kg,omitempty"`
	TimeSlotID        *uuid.UUID `json:"time_slot_id,omitempty"`
	SlotStartsAt      *time.Time `json:"slot_starts_at,omitempty"`
	SlotEndsAt        *time.Time `json:"slot_ends_at,omitempty"`
	EventSlug         string     `json:"event_slug,omitempty"`
	EventUF           string     `json:"event_uf,omitempty"`
	EventStageName    string     `json:"event_stage_name,omitempty"`
	EventDatesLabel   string     `json:"event_dates_label,omitempty"`
	UserEmail         string     `json:"user_email,omitempty"`
	UserDisplayName   string     `json:"user_display_name,omitempty"`
	Username          string     `json:"username,omitempty"`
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
		       ), 0),
		       COALESCE(array_to_json(e.session_dates)::text, '[]')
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
		e, err := scanEvent(rows)
		if err != nil {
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

	row := s.db.QueryRow(ctx, `
		SELECT e.id, e.series, e.season, e.slug, e.uf, e.stage_name, e.dates_label, e.dates_short,
		       e.month_code, e.slots, e.fee_cents, e.status, e.sort_order,
		       COALESCE((
		         SELECT COUNT(*)::int FROM tournament_registrations r
		         WHERE r.event_id = e.id AND r.payment_status = 'paid'
		       ), 0),
		       COALESCE(array_to_json(e.session_dates)::text, '[]')
		FROM tournament_events e
		WHERE e.slug = $1
		   OR e.uf = UPPER($1)
		   OR e.id::text = $1
		ORDER BY e.sort_order ASC
		LIMIT 1
	`, key)
	e, err := scanEvent(row)
	if errors.Is(err, pgx.ErrNoRows) {
		return Event{}, ErrNotFound
	}
	return e, err
}

type scannable interface {
	Scan(dest ...any) error
}

func scanEvent(row scannable) (Event, error) {
	var e Event
	var datesJSON string
	if err := row.Scan(
		&e.ID, &e.Series, &e.Season, &e.Slug, &e.UF, &e.StageName, &e.DatesLabel, &e.DatesShort,
		&e.MonthCode, &e.Slots, &e.FeeCents, &e.Status, &e.SortOrder, &e.PaidCount, &datesJSON,
	); err != nil {
		return Event{}, err
	}
	_ = json.Unmarshal([]byte(datesJSON), &e.SessionDates)
	if e.SessionDates == nil {
		e.SessionDates = []string{}
	}
	return e, nil
}

func (s *Service) ListAvailability(ctx context.Context, idOrSlugOrUF, date string) ([]TimeSlot, error) {
	ev, err := s.GetEvent(ctx, idOrSlugOrUF)
	if err != nil {
		return nil, err
	}
	date = strings.TrimSpace(date)
	if date == "" {
		return nil, ErrInvalidInput
	}
	if _, err := time.Parse("2006-01-02", date); err != nil {
		return nil, ErrInvalidInput
	}

	rows, err := s.db.Query(ctx, `
		SELECT id, event_id, starts_at, ends_at, status
		FROM tournament_time_slots
		WHERE event_id = $1
		  AND status = 'open'
		  AND (starts_at AT TIME ZONE 'America/Sao_Paulo')::date = $2::date
		ORDER BY starts_at ASC
	`, ev.ID, date)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	loc, _ := time.LoadLocation("America/Sao_Paulo")
	out := make([]TimeSlot, 0)
	for rows.Next() {
		var t TimeSlot
		if err := rows.Scan(&t.ID, &t.EventID, &t.StartsAt, &t.EndsAt, &t.Status); err != nil {
			return nil, err
		}
		local := t.StartsAt.In(loc)
		t.Label = fmt.Sprintf("%02d:00", local.Hour())
		out = append(out, t)
	}
	return out, rows.Err()
}

func (s *Service) RegisterAndPay(ctx context.Context, actor IdentityActor, idOrSlugOrUF string, in RegistrationInput) (Registration, error) {
	if in.Method != "pix" && in.Method != "card" {
		return Registration{}, ErrInvalidInput
	}
	fullName := strings.TrimSpace(in.FullName)
	cpf := digitsOnly(in.CPF)
	phone := digitsOnly(in.Phone)
	email := strings.TrimSpace(strings.ToLower(in.Email))
	instagram := normalizeInstagram(in.Instagram)
	if fullName == "" || len(cpf) != 11 || !validCPF(cpf) || len(phone) < 10 || !looksLikeEmail(email) || instagram == "" {
		return Registration{}, ErrInvalidInput
	}
	if in.WeightKG < 60 {
		return Registration{}, ErrWeightLow
	}
	if in.TimeSlotID == uuid.Nil {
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
	var existingSlot *uuid.UUID
	err = tx.QueryRow(ctx, `
		SELECT id, payment_status, time_slot_id FROM tournament_registrations
		WHERE event_id = $1 AND user_id = $2
		FOR UPDATE
	`, ev.ID, actor.ID).Scan(&existingID, &existingStatus, &existingSlot)
	if err == nil && existingStatus == "paid" {
		return Registration{}, ErrAlreadyPaid
	}
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return Registration{}, err
	}

	var slotEventID uuid.UUID
	var slotStatus string
	err = tx.QueryRow(ctx, `
		SELECT event_id, status FROM tournament_time_slots
		WHERE id = $1
		FOR UPDATE
	`, in.TimeSlotID).Scan(&slotEventID, &slotStatus)
	if errors.Is(err, pgx.ErrNoRows) {
		return Registration{}, ErrNotFound
	}
	if err != nil {
		return Registration{}, err
	}
	if slotEventID != ev.ID {
		return Registration{}, ErrInvalidInput
	}
	if slotStatus != "open" {
		return Registration{}, ErrSlotTaken
	}

	if existingSlot != nil && *existingSlot != in.TimeSlotID {
		_, _ = tx.Exec(ctx, `
			UPDATE tournament_time_slots SET status = 'open' WHERE id = $1 AND status <> 'booked'
		`, *existingSlot)
	}

	_, err = tx.Exec(ctx, `UPDATE tournament_time_slots SET status = 'booked' WHERE id = $1`, in.TimeSlotID)
	if err != nil {
		return Registration{}, err
	}

	payload := map[string]any{
		"method": in.Method, "kind": "tournament_entry", "uf": ev.UF,
		"instagram": instagram, "weight_kg": in.WeightKG, "time_slot_id": in.TimeSlotID.String(),
	}
	if in.Last4 != "" {
		payload["last4"] = in.Last4
	}
	raw, _ := json.Marshal(payload)
	paymentID := fmt.Sprintf("tour-%s-%s-%d", in.Method, actor.ID.String(), time.Now().UnixNano())
	now := time.Now().UTC()
	regID := uuid.New()
	if existingID != uuid.Nil {
		regID = existingID
		_, err = tx.Exec(ctx, `
			UPDATE tournament_registrations
			SET fee_cents = $2, method = $3, payment_status = 'paid',
			    provider_payment_id = $4, raw_payload = $5::jsonb, paid_at = $6,
			    full_name = $7, cpf = $8, phone = $9, email = $10, instagram = $11,
			    weight_kg = $12, time_slot_id = $13
			WHERE id = $1
		`, regID, ev.FeeCents, in.Method, paymentID, raw, now,
			fullName, cpf, phone, email, instagram, in.WeightKG, in.TimeSlotID)
	} else {
		_, err = tx.Exec(ctx, `
			INSERT INTO tournament_registrations (
				id, event_id, user_id, fee_cents, currency, method, payment_status, provider_payment_id, raw_payload, paid_at,
				full_name, cpf, phone, email, instagram, weight_kg, time_slot_id
			) VALUES ($1,$2,$3,$4,'BRL',$5,'paid',$6,$7::jsonb,$8,$9,$10,$11,$12,$13,$14,$15)
		`, regID, ev.ID, actor.ID, ev.FeeCents, in.Method, paymentID, raw, now,
			fullName, cpf, phone, email, instagram, in.WeightKG, in.TimeSlotID)
	}
	if err != nil {
		if strings.Contains(err.Error(), "tournament_registrations_time_slot_uidx") {
			return Registration{}, ErrSlotTaken
		}
		return Registration{}, err
	}

	_, _ = tx.Exec(ctx, `
		INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, payload)
		VALUES ($1,$2,'tournament_register_pay','tournament_event',$3,
		        jsonb_build_object('method',$4::text,'amount_cents',$5::int,'uf',$6::text,'user_id',$7::text,'time_slot_id',$8::text))
	`, uuid.New(), actor.ID, ev.ID.String(), in.Method, ev.FeeCents, ev.UF, actor.ID.String(), in.TimeSlotID.String())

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
		       COALESCE(r.full_name,''), COALESCE(r.cpf,''), COALESCE(r.phone,''), COALESCE(r.email,''),
		       COALESCE(r.instagram,''), r.weight_kg, r.time_slot_id,
		       ts.starts_at, ts.ends_at,
		       e.slug, e.uf, e.stage_name, e.dates_label
		FROM tournament_registrations r
		JOIN tournament_events e ON e.id = r.event_id
		LEFT JOIN tournament_time_slots ts ON ts.id = r.time_slot_id
		WHERE r.user_id = $1
		ORDER BY r.created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanRegistrations(rows, false)
}

type AdminStageStat struct {
	UF            string `json:"uf"`
	StageName     string `json:"stage_name"`
	DatesLabel    string `json:"dates_label"`
	FeeCents      int    `json:"fee_cents"`
	FinalSlots    int    `json:"final_slots"`
	Total         int    `json:"total"`
	Paid          int    `json:"paid"`
	Pending       int    `json:"pending"`
	PaidCents     int    `json:"paid_cents"`
	PendingCents  int    `json:"pending_cents"`
	SortOrder     int    `json:"sort_order"`
}

type AdminSummary struct {
	Series       string          `json:"series"`
	Season       string          `json:"season"`
	Total        int             `json:"total"`
	Paid         int             `json:"paid"`
	Pending      int             `json:"pending"`
	PaidCents    int             `json:"paid_cents"`
	PendingCents int             `json:"pending_cents"`
	ByStage      []AdminStageStat `json:"by_stage"`
}

func (s *Service) AdminSummary(ctx context.Context, series string) (AdminSummary, error) {
	out := AdminSummary{Series: "BSAK", Season: "2026", ByStage: []AdminStageStat{}}
	if s.db == nil {
		return out, ErrNotFound
	}
	if series == "" {
		series = "BSAK"
	}
	out.Series = series
	rows, err := s.db.Query(ctx, `
		SELECT e.uf, e.stage_name, e.dates_label, e.fee_cents, e.slots, e.sort_order, e.season,
		       COUNT(r.id)::int,
		       COUNT(*) FILTER (WHERE r.payment_status = 'paid')::int,
		       COUNT(*) FILTER (WHERE r.id IS NOT NULL AND r.payment_status <> 'paid')::int,
		       COALESCE(SUM(r.fee_cents) FILTER (WHERE r.payment_status = 'paid'), 0)::int,
		       COALESCE(SUM(r.fee_cents) FILTER (WHERE r.id IS NOT NULL AND r.payment_status <> 'paid'), 0)::int
		FROM tournament_events e
		LEFT JOIN tournament_registrations r ON r.event_id = e.id
		WHERE e.series = $1
		GROUP BY e.id
		ORDER BY e.sort_order ASC, e.uf ASC
	`, series)
	if err != nil {
		return out, err
	}
	defer rows.Close()
	for rows.Next() {
		var st AdminStageStat
		var season string
		if err := rows.Scan(
			&st.UF, &st.StageName, &st.DatesLabel, &st.FeeCents, &st.FinalSlots, &st.SortOrder, &season,
			&st.Total, &st.Paid, &st.Pending, &st.PaidCents, &st.PendingCents,
		); err != nil {
			return out, err
		}
		if season != "" {
			out.Season = season
		}
		out.Total += st.Total
		out.Paid += st.Paid
		out.Pending += st.Pending
		out.PaidCents += st.PaidCents
		out.PendingCents += st.PendingCents
		out.ByStage = append(out.ByStage, st)
	}
	return out, rows.Err()
}

type AdminListFilter struct {
	UF     string
	Status string
	Query  string
}

func (s *Service) AdminList(ctx context.Context, filter AdminListFilter) ([]Registration, error) {
	if s.db == nil {
		return nil, ErrNotFound
	}
	uf := strings.ToUpper(strings.TrimSpace(filter.UF))
	status := strings.ToLower(strings.TrimSpace(filter.Status))
	q := strings.TrimSpace(filter.Query)
	like := "%" + strings.ToLower(q) + "%"
	rows, err := s.db.Query(ctx, `
		SELECT r.id, r.event_id, r.user_id, r.fee_cents, r.currency, r.method, r.payment_status,
		       r.provider_payment_id, r.created_at, r.paid_at,
		       COALESCE(r.full_name,''), COALESCE(r.cpf,''), COALESCE(r.phone,''), COALESCE(r.email,''),
		       COALESCE(r.instagram,''), r.weight_kg, r.time_slot_id,
		       ts.starts_at, ts.ends_at,
		       e.slug, e.uf, e.stage_name, e.dates_label,
		       u.email, u.display_name, u.username
		FROM tournament_registrations r
		JOIN tournament_events e ON e.id = r.event_id
		JOIN users u ON u.id = r.user_id
		LEFT JOIN tournament_time_slots ts ON ts.id = r.time_slot_id
		WHERE ($1 = '' OR e.uf = $1)
		  AND ($2 = '' OR r.payment_status = $2)
		  AND (
		    $3 = '' OR
		    lower(COALESCE(r.full_name,'')) LIKE $4 OR
		    lower(COALESCE(r.email,'')) LIKE $4 OR
		    lower(COALESCE(r.cpf,'')) LIKE $4 OR
		    lower(COALESCE(r.phone,'')) LIKE $4 OR
		    lower(COALESCE(r.instagram,'')) LIKE $4 OR
		    lower(COALESCE(u.email,'')) LIKE $4 OR
		    lower(COALESCE(u.display_name,'')) LIKE $4 OR
		    lower(COALESCE(u.username,'')) LIKE $4
		  )
		ORDER BY r.created_at DESC
		LIMIT 2000
	`, uf, status, q, like)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanRegistrations(rows, true)
}

func scanRegistrations(rows pgx.Rows, withUser bool) ([]Registration, error) {
	out := make([]Registration, 0)
	for rows.Next() {
		var r Registration
		var weight *float64
		var slotID *uuid.UUID
		var starts, ends *time.Time
		args := []any{
			&r.ID, &r.EventID, &r.UserID, &r.FeeCents, &r.Currency, &r.Method, &r.PaymentStatus,
			&r.ProviderPaymentID, &r.CreatedAt, &r.PaidAt,
			&r.FullName, &r.CPF, &r.Phone, &r.Email, &r.Instagram, &weight, &slotID,
			&starts, &ends,
			&r.EventSlug, &r.EventUF, &r.EventStageName, &r.EventDatesLabel,
		}
		if withUser {
			args = append(args, &r.UserEmail, &r.UserDisplayName, &r.Username)
		}
		if err := rows.Scan(args...); err != nil {
			return nil, err
		}
		r.WeightKG = weight
		r.TimeSlotID = slotID
		r.SlotStartsAt = starts
		r.SlotEndsAt = ends
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *Service) getRegistration(ctx context.Context, id uuid.UUID) (Registration, error) {
	row := s.db.QueryRow(ctx, `
		SELECT r.id, r.event_id, r.user_id, r.fee_cents, r.currency, r.method, r.payment_status,
		       r.provider_payment_id, r.created_at, r.paid_at,
		       COALESCE(r.full_name,''), COALESCE(r.cpf,''), COALESCE(r.phone,''), COALESCE(r.email,''),
		       COALESCE(r.instagram,''), r.weight_kg, r.time_slot_id,
		       ts.starts_at, ts.ends_at,
		       e.slug, e.uf, e.stage_name, e.dates_label
		FROM tournament_registrations r
		JOIN tournament_events e ON e.id = r.event_id
		LEFT JOIN tournament_time_slots ts ON ts.id = r.time_slot_id
		WHERE r.id = $1
	`, id)
	var r Registration
	var weight *float64
	var slotID *uuid.UUID
	var starts, ends *time.Time
	err := row.Scan(
		&r.ID, &r.EventID, &r.UserID, &r.FeeCents, &r.Currency, &r.Method, &r.PaymentStatus,
		&r.ProviderPaymentID, &r.CreatedAt, &r.PaidAt,
		&r.FullName, &r.CPF, &r.Phone, &r.Email, &r.Instagram, &weight, &slotID,
		&starts, &ends,
		&r.EventSlug, &r.EventUF, &r.EventStageName, &r.EventDatesLabel,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Registration{}, ErrNotFound
	}
	if err != nil {
		return Registration{}, err
	}
	r.WeightKG = weight
	r.TimeSlotID = slotID
	r.SlotStartsAt = starts
	r.SlotEndsAt = ends
	return r, nil
}

func digitsOnly(s string) string {
	var b strings.Builder
	for _, r := range s {
		if unicode.IsDigit(r) {
			b.WriteRune(r)
		}
	}
	return b.String()
}

func normalizeInstagram(s string) string {
	s = strings.TrimSpace(s)
	s = strings.TrimPrefix(s, "https://")
	s = strings.TrimPrefix(s, "http://")
	s = strings.TrimPrefix(s, "www.")
	s = strings.TrimPrefix(s, "instagram.com/")
	s = strings.TrimPrefix(s, "@")
	s = strings.Split(s, "?")[0]
	s = strings.Trim(s, "/")
	return strings.ToLower(strings.TrimSpace(s))
}

var emailRe = regexp.MustCompile(`^[^@\s]+@[^@\s]+\.[^@\s]+$`)

func looksLikeEmail(s string) bool {
	return emailRe.MatchString(s)
}

func validCPF(cpf string) bool {
	if len(cpf) != 11 {
		return false
	}
	allSame := true
	for i := 1; i < 11; i++ {
		if cpf[i] != cpf[0] {
			allSame = false
			break
		}
	}
	if allSame {
		return false
	}
	sum := 0
	for i := 0; i < 9; i++ {
		sum += int(cpf[i]-'0') * (10 - i)
	}
	d1 := (sum * 10) % 11
	if d1 == 10 {
		d1 = 0
	}
	if d1 != int(cpf[9]-'0') {
		return false
	}
	sum = 0
	for i := 0; i < 10; i++ {
		sum += int(cpf[i]-'0') * (11 - i)
	}
	d2 := (sum * 10) % 11
	if d2 == 10 {
		d2 = 0
	}
	return d2 == int(cpf[10]-'0')
}
