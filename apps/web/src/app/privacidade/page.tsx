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
      <p className="mt-4 text-silver">
        Texto jurídico LGPD será publicado após revisão legal. A plataforma já prevê
        consentimentos, roles e exclusão sob solicitação.
      </p>
    </div>
  );
}
