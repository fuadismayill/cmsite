"use client"

import { useEffect, useState } from "react"
import { useLang } from "@/lib/psystat/i18n"

export function ServiceWorkerUpdate() {
  const { t } = useLang()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    let disposed = false
    let registration: ServiceWorkerRegistration | undefined
    let hadController = Boolean(navigator.serviceWorker.controller)

    const controllerChanged = () => {
      if (hadController && !disposed) setReady(true)
      hadController = true
    }
    const updateFound = () => {
      const worker = registration?.installing
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller && !disposed) {
          setReady(true)
        }
      })
    }
    const checkForUpdate = async () => {
      try {
        registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" })
        registration.addEventListener("updatefound", updateFound)
        if (document.visibilityState === "visible") await registration.update()
      } catch {
        // PWA support must never block the website if service workers are unavailable.
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") void registration?.update().catch(() => {})
    }

    navigator.serviceWorker.addEventListener("controllerchange", controllerChanged)
    document.addEventListener("visibilitychange", onVisibility)
    void checkForUpdate()

    return () => {
      disposed = true
      navigator.serviceWorker.removeEventListener("controllerchange", controllerChanged)
      document.removeEventListener("visibilitychange", onVisibility)
      registration?.removeEventListener("updatefound", updateFound)
    }
  }, [])

  if (!ready) return null

  return (
    <div role="status" className="fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[90] mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-2xl border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-xl lg:bottom-5">
      <span>{t("Yeni versiya hazırdır.", "A new version is ready.")}</span>
      <button type="button" className="min-h-10 rounded-lg bg-primary px-3 font-semibold text-primary-foreground" onClick={() => window.location.reload()}>
        {t("Yenilə", "Refresh")}
      </button>
    </div>
  )
}
