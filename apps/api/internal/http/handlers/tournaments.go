package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/desafiosreais/dr/apps/api/internal/http/middleware"
	"github.com/desafiosreais/dr/apps/api/internal/modules/tournaments"
	"github.com/google/uuid"
)

type TournamentsHandler struct {
	Svc *tournaments.Service
}

func (h TournamentsHandler) actor(r *http.Request) (tournaments.IdentityActor, bool) {
	u, ok := middleware.UserFromContext(r.Context())
	if !ok {
		return tournaments.IdentityActor{}, false
	}
	return tournaments.Actor(u.ID, u.Roles), true
}

func (h TournamentsHandler) ListEvents(w http.ResponseWriter, r *http.Request) {
	series := strings.TrimSpace(r.URL.Query().Get("series"))
	list, err := h.Svc.ListEvents(r.Context(), series)
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h TournamentsHandler) GetEvent(w http.ResponseWriter, r *http.Request) {
	ev, err := h.Svc.GetEvent(r.Context(), r.PathValue("idOrSlug"))
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, ev)
}

func (h TournamentsHandler) Availability(w http.ResponseWriter, r *http.Request) {
	date := r.URL.Query().Get("date")
	list, err := h.Svc.ListAvailability(r.Context(), r.PathValue("idOrSlug"), date)
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type tournamentPayBody struct {
	Source     string  `json:"source"`
	FullName   string  `json:"full_name"`
	Callsign   string  `json:"callsign"`
	CPF        string  `json:"cpf"`
	Phone      string  `json:"phone"`
	Email      string  `json:"email"`
	Instagram  string  `json:"instagram"`
	WeightKG   float64 `json:"weight_kg"`
	TimeSlotID string  `json:"time_slot_id"`
}

func (h TournamentsHandler) RegisterAndPay(w http.ResponseWriter, r *http.Request) {
	actor, ok := h.actor(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	var body tournamentPayBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	// Checkout: nome + CPF + telefone. Horário depois do pagamento.
	reg, err := h.Svc.RegisterHold(r.Context(), actor, r.PathValue("idOrSlug"), tournaments.RegistrationInput{
		FullName: body.FullName,
		Phone:    body.Phone,
		Email:    body.Email,
		CPF:      body.CPF,
		Source:   body.Source,
	})
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, reg)
}

type tournamentConfirmBody struct {
	PaymentID string `json:"payment_id"`
}

func (h TournamentsHandler) ConfirmPay(w http.ResponseWriter, r *http.Request) {
	actor, ok := h.actor(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	regID, err := uuid.Parse(strings.TrimSpace(r.PathValue("id")))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_id"})
		return
	}
	var body tournamentConfirmBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	reg, err := h.Svc.ConfirmPay(r.Context(), actor, regID, strings.TrimSpace(body.PaymentID))
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, reg)
}

func (h TournamentsHandler) JoinWaitlist(w http.ResponseWriter, r *http.Request) {
	var body struct {
		UF       string `json:"uf"`
		FullName string `json:"full_name"`
		Email    string `json:"email"`
		Phone    string `json:"phone"`
		CPF      string `json:"cpf"`
		Source   string `json:"source"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8<<10)).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	if err := h.Svc.JoinWaitlist(r.Context(), tournaments.WaitlistInput(body)); err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h TournamentsHandler) AdminWaitlist(w http.ResponseWriter, r *http.Request) {
	list, err := h.Svc.AdminWaitlist(r.Context())
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h TournamentsHandler) ListMine(w http.ResponseWriter, r *http.Request) {
	actor, ok := h.actor(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	list, err := h.Svc.ListMine(r.Context(), actor.ID)
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (h TournamentsHandler) GetMine(w http.ResponseWriter, r *http.Request) {
	actor, ok := h.actor(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	id, err := uuid.Parse(strings.TrimSpace(r.PathValue("id")))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_id"})
		return
	}
	reg, err := h.Svc.GetMine(r.Context(), actor.ID, id)
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, reg)
}

func (h TournamentsHandler) StagePulse(w http.ResponseWriter, r *http.Request) {
	pulse, err := h.Svc.StagePulse(r.Context(), r.PathValue("idOrSlug"))
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, pulse)
}

func (h TournamentsHandler) CompleteProfile(w http.ResponseWriter, r *http.Request) {
	actor, ok := h.actor(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	regID, err := uuid.Parse(strings.TrimSpace(r.PathValue("id")))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_id"})
		return
	}
	var body tournamentPayBody
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	slotID, err := uuid.Parse(strings.TrimSpace(body.TimeSlotID))
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_time_slot"})
		return
	}
	reg, err := h.Svc.CompleteProfile(r.Context(), actor, regID, tournaments.RegistrationInput{
		Callsign:   body.Callsign,
		CPF:        body.CPF,
		Instagram:  body.Instagram,
		WeightKG:   body.WeightKG,
		TimeSlotID: slotID,
	})
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, reg)
}

func (h TournamentsHandler) AdminSummary(w http.ResponseWriter, r *http.Request) {
	series := strings.TrimSpace(r.URL.Query().Get("series"))
	summary, err := h.Svc.AdminSummary(r.Context(), series)
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, summary)
}

func (h TournamentsHandler) AdminList(w http.ResponseWriter, r *http.Request) {
	list, err := h.Svc.AdminList(r.Context(), tournaments.AdminListFilter{
		UF:     r.URL.Query().Get("uf"),
		Status: r.URL.Query().Get("status"),
		Query:  r.URL.Query().Get("q"),
	})
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func mapTournamentErr(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, tournaments.ErrNotFound):
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "not_found"})
	case errors.Is(err, tournaments.ErrInvalidInput):
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_input"})
	case errors.Is(err, tournaments.ErrAlreadyPaid):
		writeJSON(w, http.StatusConflict, map[string]string{"error": "already_registered"})
	case errors.Is(err, tournaments.ErrEventClosed):
		writeJSON(w, http.StatusConflict, map[string]string{"error": "event_closed"})
	case errors.Is(err, tournaments.ErrEventFull):
		writeJSON(w, http.StatusConflict, map[string]string{"error": "event_full"})
	case errors.Is(err, tournaments.ErrPaymentPending):
		writeJSON(w, http.StatusConflict, map[string]string{"error": "payment_pending"})
	case errors.Is(err, tournaments.ErrPaymentsUnavailable):
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "payments_unavailable"})
	case errors.Is(err, tournaments.ErrSlotTaken):
		writeJSON(w, http.StatusConflict, map[string]string{"error": "slot_taken"})
	case errors.Is(err, tournaments.ErrWeightLow):
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "weight_too_low"})
	case errors.Is(err, tournaments.ErrUnauthorized):
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
	default:
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal_error"})
	}
}
