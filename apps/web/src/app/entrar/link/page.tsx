"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { GlassShell } from "@/components/layout/GlassShell";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { trackEvent } from "@/lib/analytics";
import { api } from "@/lib/api";
import { brand } from "@/lib/brand";
import { friendlyError } from "@/lib/errors";

export default function MagicLinkPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // O link só funciona uma vez; não consumir de novo em re-render.
    if (started.current) return;
    started.current = true;
    const frag = new URLSearchParams(window.location.hash.slice(1));
    const next = frag.get("next") || "/app";
    window.history.replaceState(null, "", window.location.pathname);
    api
      .consumeMagicLink(frag.get("token") || "")
      .then((user) => {
        setUser(user);
        trackEvent("login", { method: "magic_link" });
        router.replace(/^\/(?![/\\])/.test(next) ? next : "/app");
      })
      .catch((e) => setError(friendlyError(e, "Este link não é válido. Peça um novo.")));
  }, [router, setUser]);

  return (
    <GlassShell bg={brand.images.kart}>
      <GlassPanel className="mx-auto max-w-md p-7 text-center">
        <h1 className="font-display text-4xl text-white">{error ? "Link inválido" : "Entrando…"}</h1>
        {error ? (
          <>
            <p className="mt-3 text-silver">{error}</p>
            <Button href="/entrar" className="mt-6">
              Pedir novo link
            </Button>
          </>
        ) : null}
      </GlassPanel>
    </GlassShell>
  );
}
