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
            <p className="mt-1">{t("Şəxsi kabinetə giriş və formaların göndərilməsi daha təhlükəsiz oldu. Cloudflare vasitəsilə qorunma gücləndirildi, saytın yüklənməsi və mobil tətbiq kimi yenilənməsi yaxşılaşdırıldı. Görüş, məqalə və pasiyent kabinetində istifadə rahatlığı üzərində iş davam etdi.", "Sign-in and form submissions became more secure. Protection through Cloudflare was strengthened, while page loading and app-like updates on mobile were improved. The appointment, article and patient-cabinet experience was refined.")}</p>
          </section>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v5.0.0-beta.2 · 22.12.2026</summary>
            <p className="mt-2">{t("Səhifə və xidmət axtarışı, sorğu cavablarını göndərməzdən əvvəl yoxlama və daha aydın naviqasiya əlavə edildi.", "Page and service search, a review step before submitting survey answers, and clearer navigation were added.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v5.0.0-beta.1 · 21.12.2026</summary>
            <p className="mt-2">{t("Yeni şəxsi kabinet, görüş müraciətləri, nəticələr və təyin olunmuş sorğular birləşdirildi. Xidmət səhifələri, məqalələr və mobil naviqasiya yeniləndi.", "The patient cabinet brought together appointment requests, results and assigned surveys. Service pages, articles and mobile navigation were refreshed.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.2.0-beta.2 · 21.12.2026</summary>
            <p className="mt-2">{t("Saytın əsas səhifələri və görüşə yönləndirmə axını yenidən quruldu; xidmətlər və məlumat bölmələri daha aydın təqdim edildi.", "The main pages and appointment journey were reorganized, with clearer presentation of services and information.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.1.0 · 02.12.2026</summary>
            <p className="mt-2">{t("Görüş vaxtlarının seçilməsi, dəyişdirilməsi və ləğvi, ilk görüş məlumatları və xatırlatmalar təkmilləşdirildi.", "Choosing, rescheduling and cancelling appointments, first-visit details and reminders were improved.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v3.0.0 · 26.11.2026</summary>
            <p className="mt-2">{t("Yeni sayt, pasiyent kabineti, görüş müraciətləri, şəxsi nəticələr və məqalələr istifadəyə verildi.", "The new website, patient cabinet, appointment requests, private results and articles were launched.")}</p>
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
