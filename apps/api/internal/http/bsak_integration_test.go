package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"net/url"
	"os"
	"regexp"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/desafiosreais/dr/apps/api/internal/config"
	"github.com/desafiosreais/dr/apps/api/internal/http/handlers"
	"github.com/desafiosreais/dr/apps/api/internal/infra/mercadopago"
	"github.com/desafiosreais/dr/apps/api/internal/infra/resend"
	"github.com/desafiosreais/dr/apps/api/internal/modules/bookings"
	"github.com/desafiosreais/dr/apps/api/internal/modules/identity"
	"github.com/desafiosreais/dr/apps/api/internal/modules/tournaments"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Precisa de um banco descartável já migrado: TEST_DATABASE_URL=... go test ./internal/http/
func TestBsakFunnel(t *testing.T) {
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL not set")
	}
	ctx := context.Background()
	db, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	var mu sync.Mutex
	var mails []string
	payments := map[string]string{}
	fake := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(r.Body)
		mu.Lock()
		defer mu.Unlock()
		switch {
		case r.URL.Path == "/emails":
			mails = append(mails, string(raw))
			fmt.Fprint(w, `{}`)
		case r.URL.Path == "/checkout/preferences":
			fmt.Fprint(w, `{"id":"pref","init_point":"https://mp.test/pay"}`)
		case strings.HasPrefix(r.URL.Path, "/v1/payments/"):
			p, ok := payments[strings.TrimPrefix(r.URL.Path, "/v1/payments/")]
			if !ok {
				w.WriteHeader(404)
				return
			}
			fmt.Fprint(w, p)
		}
	}))
	defer fake.Close()

	mp := mercadopago.New("token")
	mp.BaseURL = fake.URL
	mailer := resend.New("key", "x@test")
	mailer.APIURL = fake.URL + "/emails"
	svc := tournaments.NewService(db, tournaments.Options{MP: mp, Mailer: mailer, SiteURL: "http://site"})
	book := handlers.BookingsHandler{Svc: bookings.NewService(db, mp, "", "", "test", true).
		WithPaymentRoute(tournaments.PaymentRefPrefix, svc.HandlePayment)}
	authH := handlers.AuthHandler{Identity: identity.NewService(db), Mailer: mailer, SiteURL: "http://site"}

	mux := http.NewServeMux()
	mux.HandleFunc("POST /webhook", book.MercadoPagoWebhook)
	mux.HandleFunc("POST /magic", authH.RequestMagicLink)
	mux.HandleFunc("POST /consume", authH.ConsumeMagicLink)
	mux.Handle("/", NewRouter(config.Config{}, db, svc))
	srv := httptest.NewServer(mux)
	defer srv.Close()

	jar, _ := cookiejar.New(nil)
	client := &http.Client{Jar: jar}
	call := func(method, path string, body any) (int, map[string]any) {
		t.Helper()
		b, _ := json.Marshal(body)
		req, _ := http.NewRequest(method, srv.URL+path, bytes.NewReader(b))
		res, err := client.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		out := map[string]any{}
		_ = json.NewDecoder(res.Body).Decode(&out)
		return res.StatusCode, out
	}
	expect := func(what string, code, want int, body map[string]any) {
		t.Helper()
		if code != want {
			t.Fatalf("%s: got %d want %d: %v", what, code, want, body)
		}
	}
	setPayment := func(id, status, ref string, amount float64) {
		mu.Lock()
		defer mu.Unlock()
		payments[id] = fmt.Sprintf(`{"id":%s,"status":%q,"external_reference":%q,"transaction_amount":%v,"currency_id":"BRL","payment_method_id":"pix"}`, id, status, ref, amount)
	}

	email := fmt.Sprintf("p%d@test.dev", time.Now().UnixNano())
	lead := map[string]any{"full_name": "Piloto Um", "phone": "(11) 99999-9999", "email": email, "source": "ref=diogo305"}

	// Lista de espera: idempotente, um único e-mail.
	wait := map[string]any{"uf": "sp", "full_name": "Piloto Um", "phone": "11999999999", "email": email, "source": "ref=diogo305"}
	for i := 0; i < 2; i++ {
		code, body := call("POST", "/api/v1/tournaments/waitlist", wait)
		expect("waitlist", code, 200, body)
	}
	if len(mails) != 1 {
		t.Fatalf("waitlist mails: %d", len(mails))
	}
	code, body := call("POST", "/api/v1/tournaments/waitlist", map[string]any{"uf": "SP", "full_name": "x", "phone": "1", "email": "x"})
	expect("bad waitlist", code, 400, body)

	code, body = call("POST", "/api/v1/auth/register", map[string]any{"email": email, "password": "12345678", "username": strings.Split(email, "@")[0], "display_name": "Piloto"})
	expect("register", code, 201, body)

	// Etapa encerrada não vende.
	_, err = db.Exec(ctx, `UPDATE tournament_events SET session_dates = ARRAY['2020-01-01'::date] WHERE uf='AM'`)
	if err != nil {
		t.Fatal(err)
	}
	code, body = call("POST", "/api/v1/tournaments/events/AM/register-pay", lead)
	expect("closed", code, 409, body)

	// Etapa futura com um turno.
	if _, err = db.Exec(ctx, `
		DELETE FROM tournament_registrations WHERE event_id = (SELECT id FROM tournament_events WHERE uf='SP');
		DELETE FROM tournament_time_slots WHERE event_id = (SELECT id FROM tournament_events WHERE uf='SP');
		UPDATE tournament_events SET session_dates = ARRAY[(now() + interval '30 days')::date] WHERE uf='SP';
		INSERT INTO tournament_time_slots (id,event_id,starts_at,ends_at)
		SELECT gen_random_uuid(), id, now() + interval '30 days', now() + interval '30 days 20 minutes' FROM tournament_events WHERE uf='SP'`); err != nil {
		t.Fatal(err)
	}
	code, body = call("POST", "/api/v1/tournaments/events/SP/register-pay", lead)
	expect("hold", code, 200, body)
	if body["checkout_url"] != "https://mp.test/pay" || body["payment_status"] != "pending" {
		t.Fatalf("hold: %v", body)
	}
	id := body["id"].(string)
	confirm := "/api/v1/tournaments/registrations/" + id + "/confirm-pay"
	ref := tournaments.PaymentRefPrefix + id

	// "Já paguei" sem pagamento não confirma nada.
	code, body = call("POST", confirm, map[string]any{"method": "pix"})
	expect("no payment", code, 409, body)
	setPayment("1", "pending", ref, 350)
	code, body = call("POST", confirm, map[string]any{"payment_id": "1"})
	expect("pending", code, 409, body)
	setPayment("2", "approved", tournaments.PaymentRefPrefix+"00000000-0000-0000-0000-000000000000", 350)
	code, body = call("POST", confirm, map[string]any{"payment_id": "2"})
	expect("someone else's payment", code, 400, body)
	setPayment("3", "approved", ref, 1)
	code, body = call("POST", confirm, map[string]any{"payment_id": "3"})
	expect("underpaid", code, 400, body)

	// Lembrete: só um por janela.
	if _, err = db.Exec(ctx, `UPDATE tournament_registrations SET created_at = now() - interval '40 minutes' WHERE id=$1`, id); err != nil {
		t.Fatal(err)
	}
	for i, want := range []int{1, 0} {
		n, err := svc.SendDueReminders(ctx)
		if err != nil || n != want {
			t.Fatalf("reminder run %d: n=%d err=%v", i, n, err)
		}
	}

	setPayment("4", "approved", ref, 350)
	before := len(mails)
	for i := 0; i < 2; i++ {
		code, body = call("POST", "/webhook?type=payment&data.id=4", nil)
		expect("webhook", code, 200, body)
	}
	if len(mails) != before+1 {
		t.Fatalf("paid mails: %d", len(mails)-before)
	}
	code, body = call("GET", "/api/v1/me/tournament-registrations/"+id, nil)
	expect("get", code, 200, body)
	if body["payment_status"] != "paid" || body["method"] != "pix" {
		t.Fatalf("not paid: %v", body)
	}
	code, body = call("POST", "/webhook?topic=merchant_order&id=9", nil)
	expect("merchant order", code, 200, body)

	// Link de acesso, com um navegador sem sessão.
	client.Jar, _ = cookiejar.New(nil)
	code, body = call("POST", "/magic", map[string]any{"email": "ninguem@test.dev"})
	expect("magic unknown", code, 200, body)
	n := len(mails)
	code, body = call("POST", "/magic", map[string]any{"email": email, "next": "/app"})
	expect("magic", code, 200, body)
	var token string
	for i := 0; i < 50 && token == ""; i++ {
		time.Sleep(20 * time.Millisecond)
		mu.Lock()
		if len(mails) > n {
			if m := regexp.MustCompile(`token=([\w-]+)`).FindStringSubmatch(mails[len(mails)-1]); m != nil {
				token, _ = url.QueryUnescape(m[1])
			}
		}
		mu.Unlock()
	}
	code, body = call("POST", "/consume", map[string]any{"token": token})
	expect("consume", code, 200, body)
	code, body = call("GET", "/api/v1/auth/me", nil)
	expect("me", code, 200, body)
	code, body = call("POST", "/consume", map[string]any{"token": token})
	expect("reuse", code, 401, body)

	// Outro piloto: a única vaga já foi vendida.
	client.Jar, _ = cookiejar.New(nil)
	other := "o" + email
	code, body = call("POST", "/api/v1/auth/register", map[string]any{"email": other, "password": "12345678", "username": strings.Split(other, "@")[0]})
	expect("register other", code, 201, body)
	lead["email"] = other
	code, body = call("POST", "/api/v1/tournaments/events/SP/register-pay", lead)
	expect("full", code, 409, body)
	if body["error"] != "event_full" {
		t.Fatalf("full: %v", body)
	}

	// Reembolso libera a vaga.
	setPayment("4", "refunded", ref, 350)
	code, body = call("POST", "/webhook?type=payment&data.id=4", nil)
	expect("refund", code, 200, body)
	code, body = call("POST", "/api/v1/tournaments/events/SP/register-pay", lead)
	expect("after refund", code, 200, body)
}
