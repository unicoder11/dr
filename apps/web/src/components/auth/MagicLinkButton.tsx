"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { friendlyError } from "@/lib/errors";

export function MagicLinkButton({ email, next }: { email: string; next?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "sent") {
    return (
      <p role="status" className="rounded-2xl border border-lime/35 bg-lime/10 p-4 text-sm text-white">
        Se {email} tiver conta, o link chega em instantes. Ele vale por 30 minutos. Confira também o
        spam.
      </p>
    );
  }

  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        className="w-full"
        disabled={state === "busy"}
        onClick={async () => {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setError("Informe seu e-mail primeiro.");
            return;
          }
          setError(null);
          setState("busy");
          try {
            await api.requestMagicLink({ email: email.trim(), next });
            setState("sent");
          } catch (e) {
            setError(friendlyError(e));
            setState("idle");
          }
        }}
      >
        {state === "busy" ? "Enviando…" : "Receber link de acesso por e-mail"}
      </Button>
      {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
    </div>
  );
}
