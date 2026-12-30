package resend

import (
	"context"
	"html"
	"strings"
)

// Action é um e-mail curto com um único botão.
type Action struct {
	Subject string
	Name    string
	Lines   []string
	Button  string
	URL     string
	Footer  string
}

func (c *Client) SendAction(ctx context.Context, to string, a Action) error {
	htmlBody, textBody := a.render()
	return c.Send(ctx, to, a.Subject, htmlBody, textBody)
}

func (a Action) render() (htmlBody, textBody string) {
	name := strings.TrimSpace(a.Name)
	if name == "" {
		name = "piloto"
	}
	e := html.EscapeString
	var lines strings.Builder
	for _, l := range a.Lines {
		lines.WriteString("<p>" + e(l) + "</p>")
	}
	htmlBody = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>` + e(a.Subject) + `</title></head>
<body style="margin:0;padding:32px 16px;background:#17191D;color:#C9CDD3;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:520px;margin:0 auto;padding:28px;background:#1E2126;border:1px solid #454B52;border-radius:12px;font-size:16px;line-height:1.5;">
<p style="margin:0;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#C7F000;">Desafios Reais</p>
<h1 style="margin:12px 0 16px;font-size:26px;line-height:1.2;color:#F5F5F2;">` + e(a.Subject) + `</h1>
<p>Olá, <strong style="color:#F5F5F2;">` + e(name) + `</strong>!</p>` + lines.String() + `
<p style="margin:24px 0;"><a href="` + e(a.URL) + `" style="display:inline-block;background:#C7F000;color:#17191D;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:6px;">` + e(a.Button) + `</a></p>
<p style="font-size:13px;">` + e(a.Footer) + `</p>
</div></body></html>`
	textBody = "Olá, " + name + "!\n\n" + strings.Join(a.Lines, "\n\n") + "\n\n" +
		a.Button + ": " + a.URL + "\n\n" + a.Footer + "\n\nEquipe Desafios Reais\n"
	return htmlBody, textBody
}
