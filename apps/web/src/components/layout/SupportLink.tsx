"use client";


import { trackEvent } from "@/lib/analytics";

const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "");

export const supportHref = WHATSAPP
  ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Oi! Tenho uma dúvida sobre o BSAK.")}`
  : "mailto:oi@desafiosreais.com?subject=D%C3%BAvida%20sobre%20o%20BSAK";

/** WhatsApp quando NEXT_PUBLIC_WHATSAPP_NUMBER existe; senão, e-mail. */
export function SupportLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={supportHref}
      target={WHATSAPP ? "_blank" : undefined}
      rel="noopener noreferrer"
      className={`font-semibold text-lime hover:text-white ${className}`}
      onClick={() => trackEvent("contact", { method: WHATSAPP ? "whatsapp" : "email" })}
    >
      {WHATSAPP ? "Tirar dúvida no WhatsApp" : "Tirar dúvida por e-mail"}
    </a>
  );
}
