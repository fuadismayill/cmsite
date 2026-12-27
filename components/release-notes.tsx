"use client"

import { useEffect, useRef, useState } from "react"
import { useLang } from "@/lib/psystat/i18n"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { WifiOff, X } from "lucide-react"
import { version } from "../package.json"

export function ReleaseNotes() {
  const { t } = useLang()
  const [offline, setOffline] = useState(false)
  const [notice, setNotice] = useState("")
  const [open, setOpen] = useState(false)
  const start = useRef<number | null>(null)

  useEffect(() => {
    setOffline(!navigator.onLine)
    const disconnected = () => setOffline(true)
    const connected = () => { setOffline(false); setNotice("online") }
    try {
      const prior = localStorage.getItem("cm:release")
      if (prior !== version) setNotice("release")
      localStorage.setItem("cm:release", version)
    } catch {}
    window.addEventListener("offline", disconnected)
    window.addEventListener("online", connected)
    return () => {
      window.removeEventListener("offline", disconnected)
      window.removeEventListener("online", connected)
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(""), notice === "online" ? 3500 : 8500)
    return () => clearTimeout(id)
  }, [notice])

  const title = t("Yeniliklər və versiya tarixçəsi", "What's new & version history")
  return <>
    {(offline || notice) && <div role="status" className="cm-toast no-print fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-2xl border bg-popover px-4 py-2 text-sm text-popover-foreground shadow-xl lg:bottom-5">
      {offline ? <><WifiOff size={17}/>{t("İnternet bağlantısı yoxdur", "You are offline")}</> :
        notice === "online" ? t("Bağlantı bərpa olundu", "Back online") :
        <button className="min-h-10 font-medium" onClick={() => { setOpen(true); setNotice("") }}>{title} · v{version}</button>}
      {!offline && <button className="grid size-10 place-items-center" onClick={() => setNotice("")} aria-label={t("Bağla", "Close")}><X size={16}/></button>}
    </div>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="min-h-10 rounded-lg px-2 hover:underline" aria-label={title + " v" + version}>v{version}</DialogTrigger>
      <DialogContent className="workspace-more-sheet max-h-[80dvh] overflow-y-auto text-left"
        onTouchStart={e => { start.current = e.currentTarget.scrollTop <= 0 ? e.touches[0].clientY : null }}
        onTouchEnd={e => { if (start.current !== null && e.changedTouches[0].clientY - start.current > 90) setOpen(false) }}>
        <DialogTitle>{title}</DialogTitle>
        <div className="grid gap-4 text-sm leading-6">
          <section>
            <strong>CM Site · v{version} · 26.12.2026</strong>
            <p className="mt-1">{t("Şəxsi kabinet və görüş prosesi təkmilləşdirildi. Saytın təhlükəsizliyi, sürəti və mobil istifadəsi üzərində yeniliklər edildi.", "The patient cabinet and appointment experience were improved, alongside updates to website security, performance and mobile usability.")}</p>
          </section>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v5.0.0-beta.2 · 22.12.2026</summary>
            <p className="mt-2">{t("Naviqasiya və sorğularla işləmək daha rahat oldu.", "Navigation and survey flows became easier to use.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v5.0.0-beta.1 · 21.12.2026</summary>
            <p className="mt-2">{t("Şəxsi kabinet, görüş müraciətləri və məqalələr yeniləndi.", "The patient cabinet, appointment requests and articles were updated.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.2.0-beta.2 · 21.12.2026</summary>
            <p className="mt-2">{t("Saytın görünüşü və əsas bölmələri yeniləndi.", "The website design and main sections were refreshed.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.1.0 · 02.12.2026</summary>
            <p className="mt-2">{t("Görüşlərin idarə edilməsi və xatırlatmalar təkmilləşdirildi.", "Appointment management and reminders were improved.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v3.0.0 · 26.11.2026</summary>
            <p className="mt-2">{t("Yeni sayt və şəxsi kabinet istifadəyə verildi.", "The new website and patient cabinet were launched.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v0.1.0 · 08.11.2026 — {t("Başlanğıc buraxılış", "Initial release")}</summary>
            <p className="mt-2">{t("Saytın ilkin versiyası yaradıldı.", "The first version of the website was created.")}</p>
          </details>
        </div>
      </DialogContent>
    </Dialog>
  </>
}
