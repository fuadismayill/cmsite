"use client";

import { useEffect, useState } from "react";
import { database, socialProviders } from "@/lib/portal";
import { useLang } from "@/lib/psystat/i18n";
import { Button } from "./ui/button";

type Provider = "google" | "apple";

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-[19px] shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.66 5.94c4.48-4.14 7.12-10.24 7.12-17.59Z"/>
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.94 23.94 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 4)"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.66-5.94c-2.13 1.43-4.85 2.27-8.24 2.27-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
    </svg>
  );
}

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
    if (disabled || pending) return;
    setPending(provider);
    setFailed(false);
    try {
      const booking = new URLSearchParams(location.search).get("next") === "gorus";
      sessionStorage.setItem("cm-oauth", JSON.stringify({ booking, started: Date.now() }));
      const { error } = await database().auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: new URL("/kabinet", window.location.origin).toString(),
          ...(provider === "google" ? { queryParams: { prompt: "select_account" } } : {}),
        },
      });
      if (error) throw error;
    } catch {
      sessionStorage.removeItem("cm-oauth");
      setPending(null);
      setFailed(true);
    }
  }

  if (!enabled.length) return null;
  return (
    <div className="grid gap-3">
      {enabled.map(provider => (
        <Button
          type="button"
          key={provider}
          variant="outline"
          className="relative h-12 w-full justify-center gap-3 rounded-xl border-border/80 bg-background/80 font-medium shadow-sm hover:border-primary/25 hover:bg-accent/60"
          disabled={disabled || !!pending}
          aria-busy={pending === provider}
          onClick={() => start(provider)}
        >
          {pending === provider ? (
            <span className="size-[18px] animate-spin rounded-full border-2 border-current/25 border-t-current" aria-hidden="true"/>
          ) : provider === "google" ? (
            <GoogleMark/>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[19px] shrink-0 fill-current">
              <path d="M16.37 12.3c.02 2.16 1.9 2.88 1.92 2.89-.02.05-.3 1.03-.99 2.04-.6.87-1.22 1.73-2.2 1.75-.96.02-1.27-.57-2.37-.57-1.1 0-1.45.55-2.36.59-.95.04-1.67-.94-2.28-1.8-1.24-1.8-2.18-5.1-.91-7.32.63-1.1 1.75-1.8 2.97-1.82.93-.02 1.8.63 2.37.63.57 0 1.64-.78 2.77-.66.47.02 1.8.19 2.65 1.43-.07.04-1.58.92-1.57 2.84ZM14.55 5.9c.5-.6.84-1.43.75-2.26-.72.03-1.6.48-2.12 1.08-.47.53-.88 1.38-.77 2.2.8.06 1.64-.4 2.14-1.02Z"/>
            </svg>
          )}
          <span>
            {pending === provider
              ? t("Yönləndirilir…", "Redirecting…")
              : provider === "google"
                ? t("Google ilə davam et", "Continue with Google")
                : t("Apple ilə davam et", "Continue with Apple")}
          </span>
        </Button>
      ))}
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t("Giriş pəncərəsi açılmadı. Yenidən cəhd edin və ya e-poçtla daxil olun.", "Could not start sign-in. Retry or use email.")}
        </p>
      )}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border"/>{t("və ya e-poçtla", "or use email")}<span className="h-px flex-1 bg-border"/>
      </div>
    </div>
  );
}
