package handlers

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/desafiosreais/dr/apps/api/internal/http/middleware"
	"github.com/desafiosreais/dr/apps/api/internal/modules/tournaments"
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

type tournamentPayBody struct {
	Method string `json:"method"`
	Holder string `json:"holder"`
	Number string `json:"number"`
	Expiry string `json:"expiry"`
	CVV    string `json:"cvv"`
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
	method := strings.ToLower(strings.TrimSpace(body.Method))
	last4 := ""
	if method == "card" {
		digits := onlyDigits(body.Number)
		if len(digits) < 13 || len(body.CVV) < 3 || strings.TrimSpace(body.Holder) == "" || strings.TrimSpace(body.Expiry) == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_card"})
			return
		}
		if len(digits) >= 4 {
			last4 = digits[len(digits)-4:]
		}
	}
	reg, err := h.Svc.RegisterAndPay(r.Context(), actor, r.PathValue("idOrSlug"), method, last4)
	if err != nil {
		mapTournamentErr(w, err)
		return
	}
	writeJSON(w, http.StatusOK, reg)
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

func (h TournamentsHandler) AdminList(w http.ResponseWriter, r *http.Request) {
	uf := r.URL.Query().Get("uf")
	list, err := h.Svc.AdminList(r.Context(), uf)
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
	case errors.Is(err, tournaments.ErrUnauthorized):
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
	default:
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal_error"})
	}
}
