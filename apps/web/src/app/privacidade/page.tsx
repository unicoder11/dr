import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Privacidade",
  description: "Política de privacidade da DESAFIOS REAIS.",
  path: "/privacidade",
});

export default function PrivacidadePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-28">
      <h1 className="font-display text-5xl text-white">Privacidade</h1>
      <div className="mt-6 space-y-5 text-silver">
        <p>
          <strong className="text-white">O que coletamos.</strong> Na lista de espera: nome, e-mail,
          telefone, estado e a origem da visita. Na inscrição, também CPF, peso, Instagram e horário
          de prova.
        </p>
        <p>
          <strong className="text-white">Para que usamos.</strong> Para avisar sobre o campeonato,
          processar sua inscrição e organizar a prova.
        </p>
        <p>
          <strong className="text-white">Com quem compartilhamos.</strong> Mercado Pago processa os
          pagamentos do BSAK, Resend envia os e-mails e o Google Tag Manager mede o uso do site.
        </p>
        <p>
          <strong className="text-white">Como pedir acesso, correção ou exclusão.</strong> Escreva
          para{" "}
          <a className="text-lime" href="mailto:oi@desafiosreais.com">
            oi@desafiosreais.com
          </a>
          .
        </p>
      </div>

    </div>
  );
}
