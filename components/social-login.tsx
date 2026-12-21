"use client";

import { useEffect, useState } from "react";
import { database, socialProviders } from "@/lib/portal";
import { useLang } from "@/lib/psystat/i18n";
import { Button } from "./ui/button";

type Provider = "google" | "apple";

export function SocialLogin({ disabled }: { disabled: boolean }) {
  const { t } = useLang();
  const [enabled, setEnabled] = useState<Provider[]>([]);
  const [pending, setPending] = useState<Provider | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    socialProviders(request.signal).then(setEnabled).catch(() => setEnabled([]));
    const reset = () => setPending(null);
    window.addEventListener("pageshow", reset);
    return () => {
      request.abort();
      window.removeEventListener("pageshow", reset);
    };
  }, []);

  async function start(provider: Provider) {
    setPending(provider);
    setFailed(false);
    try {
      const booking = new URLSearchParams(location.search).get("next") === "gorus";
      sessionStorage.setItem("cm-oauth", JSON.stringify({ booking, started: Date.now() }));
      const { error } = await database().auth.signInWithOAuth({
        provider,
        options: { redirectTo: "https://chinaramammadova.com/kabinet" },
      });
      if (error) throw error;
    } catch {
      setPending(null);
      setFailed(true);
    }
  }

  if (!enabled.length) return null;
  return (
    <div className="grid gap-3">
      {enabled.map(provider => (
        <Button type="button" key={provider} variant="outline" disabled={disabled || !!pending}
          aria-busy={pending === provider} onClick={() => start(provider)}>
          {pending === provider ? t("Yönləndirilir…", "Redirecting…") : provider === "google"
            ? t("Google ilə davam et", "Continue with Google")
            : t("Apple ilə davam et", "Continue with Apple")}
        </Button>
      ))}
      {failed && <p role="alert" className="text-sm text-destructive">
        {t("Giriş pəncərəsi açılmadı. Yenidən cəhd edin və ya e-poçtla daxil olun.", "Could not start sign-in. Retry or use email.")}
      </p>}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border"/>{t("və ya e-poçtla", "or use email")}<span className="h-px flex-1 bg-border"/>
      </div>
    </div>
  );
}
