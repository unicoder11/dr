package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/desafiosreais/dr/apps/api/internal/auth"
	"github.com/desafiosreais/dr/apps/api/internal/http/middleware"
	"github.com/desafiosreais/dr/apps/api/internal/infra/resend"
	"github.com/desafiosreais/dr/apps/api/internal/modules/community"
	"github.com/desafiosreais/dr/apps/api/internal/modules/identity"
)

type AuthHandler struct {
	Identity  *identity.Service
	Community *community.Service
	Mailer    *resend.Client
	SiteURL   string
	Secure    bool
}

type registerReq struct {
	Email        string `json:"email"`
	Password     string `json:"password"`
	Username     string `json:"username"`
	DisplayName  string `json:"display_name"`
	FullName     string `json:"full_name"`
	CPF          string `json:"cpf"`
	Phone        string `json:"phone"`
	ReferralCode string `json:"referral_code"`
}

type loginReq struct {
	Email    string `json:"email"`
	Password string `json:"password"`
	CPF      string `json:"cpf"`
	Phone    string `json:"phone"`
}

func (h AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var req registerReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	if strings.TrimSpace(req.CPF) != "" {
		h.registerPilot(w, r, req)
		return
	}
	user, err := h.Identity.Register(r.Context(), identity.RegisterInput{
		Email:       req.Email,
		Password:    req.Password,
		Username:    req.Username,
		DisplayName: req.DisplayName,
	})
	if err != nil {
		switch {
		case errors.Is(err, identity.ErrEmailTaken):
			writeJSON(w, http.StatusConflict, map[string]string{"error": "email_taken"})
		case errors.Is(err, identity.ErrUsernameTaken):
			writeJSON(w, http.StatusConflict, map[string]string{"error": "username_taken"})
		default:
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		}
		return
	}
	h.afterRegister(r, user, req.ReferralCode)
	h.sendWelcome(r.Context(), user)

	// Auto-login so the browser keeps a session right after signup.
	token, logged, err := h.Identity.Login(r.Context(), req.Email, req.Password, r.UserAgent(), r.RemoteAddr)
	if err != nil {
		log.Printf("register auto-login: %v", err)
		writeJSON(w, http.StatusCreated, user)
		return
	}
	h.setSessionCookie(w, token)
	writeJSON(w, http.StatusCreated, logged)
}

func (h AuthHandler) registerPilot(w http.ResponseWriter, r *http.Request, req registerReq) {
	name := strings.TrimSpace(req.FullName)
	if name == "" {
		name = strings.TrimSpace(req.DisplayName)
	}
	user, created, err := h.Identity.RegisterPilot(r.Context(), identity.PilotInput{
		FullName: name,
		CPF:      req.CPF,
		Phone:    req.Phone,
	})
	if err != nil {
		switch {
		case errors.Is(err, identity.ErrCPFTaken):
			writeJSON(w, http.StatusConflict, map[string]string{"error": "cpf_taken"})
		case errors.Is(err, identity.ErrUsernameTaken):
			writeJSON(w, http.StatusConflict, map[string]string{"error": "username_taken"})
		default:
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_input"})
		}
		return
	}
	if created {
		h.afterRegister(r, user, req.ReferralCode)
	}
	token, logged, err := h.Identity.LoginCPF(r.Context(), req.CPF, req.Phone, r.UserAgent(), r.RemoteAddr)
	if err != nil {
		log.Printf("pilot auto-login: %v", err)
		status := http.StatusOK
		if created {
			status = http.StatusCreated
		}
		writeJSON(w, status, user)
		return
	}
	h.setSessionCookie(w, token)
	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}
	writeJSON(w, status, logged)
}

func (h AuthHandler) afterRegister(r *http.Request, user identity.User, referral string) {
	if h.Community == nil {
		return
	}
	_ = h.Community.GrantFirstSteps(r.Context(), user.ID)
	_, _ = h.Community.EnsureReferralCode(r.Context(), user.ID)
	if referral != "" {
		_ = h.Community.AttributeReferral(r.Context(), user.ID, referral)
	}
}

func (h AuthHandler) sendWelcome(ctx context.Context, user identity.User) {
	if h.Mailer == nil || !h.Mailer.Enabled() || user.Email == "" {
		return
	}
	subject, htmlBody, textBody := resend.Welcome(user.DisplayName, user.Username, h.SiteURL)
	if err := h.Mailer.Send(ctx, user.Email, subject, htmlBody, textBody); err != nil {
		log.Printf("welcome email: %v", err)
	}
}

func (h AuthHandler) setSessionCookie(w http.ResponseWriter, token string) {
	http.SetCookie(w, &http.Cookie{
		Name:     auth.SessionCookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		Secure:   h.Secure,
		SameSite: http.SameSiteLaxMode,
		Expires:  time.Now().Add(30 * 24 * time.Hour),
	})
}

func (h AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	var (
		token string
		user  identity.User
		err   error
	)
	if strings.TrimSpace(req.CPF) != "" {
		token, user, err = h.Identity.LoginCPF(r.Context(), req.CPF, req.Phone, r.UserAgent(), r.RemoteAddr)
	} else {
		token, user, err = h.Identity.Login(r.Context(), req.Email, req.Password, r.UserAgent(), r.RemoteAddr)
	}
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "invalid_credentials"})
		return
	}
	h.setSessionCookie(w, token)
	writeJSON(w, http.StatusOK, user)
}

// RequestMagicLink responde sempre igual para não revelar quais e-mails têm conta.
func (h AuthHandler) RequestMagicLink(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email string `json:"email"`
		Next  string `json:"next"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	if h.Mailer == nil || !h.Mailer.Enabled() {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "email_unavailable"})
		return
	}
	// Em segundo plano: o tempo de resposta também não pode revelar a conta.
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
		defer cancel()
		token, user, err := h.Identity.CreateLoginToken(ctx, req.Email)
		if err != nil {
			if !errors.Is(err, identity.ErrNotFound) {
				log.Printf("magic link: %v", err)
			}
			return
		}
		frag := url.Values{"token": {token}}
		if safeNext(req.Next) {
			frag.Set("next", req.Next)
		}
		// O token vai no fragmento: não chega a logs de servidor nem ao Referer.
		link := strings.TrimRight(h.SiteURL, "/") + "/entrar/link#" + frag.Encode()
		if err := h.Mailer.SendAction(ctx, user.Email, resend.Action{
			Subject: "Seu link de acesso",
			Name:    user.DisplayName,
			Lines:   []string{"Toque no botão para entrar na sua conta, sem senha. O link vale por 30 minutos e só funciona uma vez."},
			Button:  "Entrar",
			URL:     link,
			Footer:  "Se você não pediu este acesso, ignore este e-mail.",
		}); err != nil {
			log.Printf("magic link email: %v", err)
		}
	}()
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func safeNext(next string) bool {
	return len(next) < 300 && strings.HasPrefix(next, "/") &&
		!strings.HasPrefix(next, "//") && !strings.Contains(next, "\\")
}

func (h AuthHandler) ConsumeMagicLink(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Token string `json:"token"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Token == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid_json"})
		return
	}
	token, user, err := h.Identity.LoginWithToken(r.Context(), req.Token, r.UserAgent(), r.RemoteAddr)
	if err != nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "link_expired"})
		return
	}
	h.setSessionCookie(w, token)
	writeJSON(w, http.StatusOK, user)
}

func (h AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie(auth.SessionCookieName)
	if err == nil {
		_ = h.Identity.Logout(r.Context(), c.Value)
	}
	http.SetCookie(w, &http.Cookie{
		Name:     auth.SessionCookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   h.Secure,
		MaxAge:   -1,
	})
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	u, ok := middleware.UserFromContext(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	writeJSON(w, http.StatusOK, u)
}
