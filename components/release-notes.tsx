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
            <strong>CM Site · v{version}</strong>
            <p className="mt-1">{t("22.12.2026 — İctimai sayt, pasiyent kabineti və CM Forms üçün yenilənmiş menyu, səhifə axtarışı və sorğu göndərməzdən əvvəl cavabları yoxlama imkanı.", "22 Dec 2026 — Updated navigation for the public site, patient cabinet and CM Forms, page search, and the ability to review answers before submitting a survey.")}</p>
            <p className="mt-1">{t("26.12.2026 — Giriş və form təhlükəsizliyi, Cloudflare Turnstile, məlumatların keşlənmədən qorunması və ana səhifənin yüklənmə sürəti təkmilləşdirildi.", "26 Dec 2026 — Improved sign-in and form security, Cloudflare Turnstile, protection against caching private data, and homepage loading performance.")}</p>
          </section>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v5.0.0-beta.1 · 21.12.2026</summary>
            <p className="mt-2">{t("Pasiyent paneli, e-poçt keçidi ilə giriş, daha ağıllı görüş vaxtı seçimi, məqalələri saxlamaq və PWA dəstəyi.", "Patient dashboard, email-link sign-in, smarter appointment booking, saved articles and PWA support.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.2.0-beta.2 · 21.12.2026</summary>
            <p className="mt-2">{t("Yeni menyu quruluşu, AZ/EN dil seçimi, görünüş parametrləri və saytın əsas bölmələrinin vahid dizaynda birləşdirilməsi.", "New navigation, AZ/EN language selection, appearance settings and a unified design across the main website sections.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">{t("Əvvəlki inkişaf mərhələləri", "Earlier development milestones")} · 2026</summary>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              <li><strong>08–26.11 · </strong>{t("İlkin CM saytının yaradılması, Next.js-ə keçid, pasiyent kabineti, nəticələr, görüş müraciətləri və məqalələr.", "Initial CM website, migration to Next.js, patient cabinet, results, appointment requests and articles.")}</li>
              <li><strong>27.11–02.12 · </strong>{t("Görüşlərin ləğvi və dəyişdirilməsi, təqvim xatırlatmaları, mobil görünüş və naviqasiya yenilikləri.", "Appointment cancellation and rescheduling, calendar reminders, mobile layout and navigation improvements.")}</li>
              <li><strong>07.10 · CM Lab v0.1.0 — </strong>{t("Layihənin ilkin versiyası: hesablar, məlumat dəstləri, statistik analiz, qrafiklər və nəticələr bölməsi.", "First project version: accounts, datasets, statistical analysis, charts and results workspace.")}</li>
            </ul>
          </details>
          <p className="border-t pt-3 text-xs text-muted-foreground">{t("Qeyd: 4.2.0-dan əvvəlki bütün işlər ayrıca semantik versiya nömrəsi ilə buraxılmayıb. Ona görə tarixçədə uydurma versiyalar deyil, Git tarixçəsində təsdiqlənən inkişaf mərhələləri göstərilir.", "Note: work before 4.2.0 was not published under separate semantic version numbers. The history therefore shows verified development milestones rather than invented version labels.")}</p>
        </div>
      </DialogContent>
    </Dialog>
  </>
}
