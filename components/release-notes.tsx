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
            <p className="mt-1">{t("Buraxılış namizədi: sayt, pasiyent kabineti və CM Forms arasında keçidlər üçün PWA yenilənmə yoxlaması vahidləşdirildi. Service Worker yeniləməsi istifadəçiyə bildirilir; açıq forma cavablarını itirməmək üçün səhifə məcburi yenilənmir.", "Release candidate: unified PWA update checks across the website, patient cabinet and CM Forms. Service Worker updates are surfaced to the user; the page is not forcibly reloaded, protecting unsaved form answers.")}</p>
            <p className="mt-1">{t("Giriş və təsdiqləmə axınlarında Cloudflare Turnstile, Google OAuth üçün PKCE, callback təmizliyi və auth/referrer keş siyasəti gücləndirildi. Pasiyent kabineti və autentifikasiya cavabları keşlənmədən qorundu.", "Cloudflare Turnstile was added to sign-in and verification flows; Google OAuth PKCE, callback cleanup and auth/referrer cache policies were hardened. Patient cabinet and authentication responses are protected from caching.")}</p>
            <p className="mt-1">{t("CM Forms cavablarının göndərilməsi etibarlı server endpoint-i üzərindən yoxlanılır: origin və sorğu ölçüsü nəzarəti, təsdiqlənmiş göndərişlər üçün limitləmə və anonim cavabların qorunması əlavə edildi. Ana səhifənin LCP göstəricisi üçün giriş animasiyası çıxarıldı.", "CM Forms submissions are validated through a trusted server endpoint, with origin and request-size checks, rate limiting for verified submissions and safeguards for anonymous responses. The homepage entrance animation was removed to improve LCP.")}</p>
          </section>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v5.0.0-beta.2 · 22.12.2026</summary>
            <p className="mt-2">{t("Sayt, pasiyent kabineti və CM Forms üçün menyu/naviqasiya yeniləndi. İctimai səhifələrdə axtarış əlavə olundu. Sorğunu göndərməzdən əvvəl istifadəçi cavablarını nəzərdən keçirə bilir; forma tamamlama axını daha aydın edildi.", "Navigation was refreshed across the website, patient cabinet and CM Forms. Public-page search was added. Users can review their answers before submitting a survey, and the completion flow was clarified.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v5.0.0-beta.1 · 21.12.2026</summary>
            <p className="mt-2">{t("Pasiyent kabinetinin əsas axınları birləşdirildi: e-poçt keçidi ilə giriş, görüş üçün uyğun vaxtların seçilməsi, görüş müraciətinin nəzərdən keçirilməsi, nəticələrə və məqalələrə çıxış. Məqalələri yadda saxlamaq və saytı PWA kimi quraşdırmaq imkanı əlavə edildi.", "Core patient-cabinet flows were brought together: email-link sign-in, selecting available appointment times, reviewing appointment requests, and access to results and articles. Article saving and PWA installation were added.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.2.0-beta.2 · 21.12.2026</summary>
            <p className="mt-2">{t("Saytın əsas bölmələri vahid vizual sistemə keçirildi. Naviqasiya və hesab menyusu yeniləndi, AZ/EN dil seçimi və görünüş parametrləri daha aydın qruplaşdırıldı. Görüş, nəticə, məqalə və sorğu bölmələrinin kabinet daxilində təqdimatı uyğunlaşdırıldı.", "The main website sections moved to a unified visual system. Navigation and account menus were refreshed, AZ/EN language selection and appearance settings were grouped more clearly, and appointments, results, articles and surveys were aligned within the cabinet.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.1.0 · 02.12.2026</summary>
            <p className="mt-2">{t("İctimai naviqasiya sadələşdirildi; ikonların arxa dekorativ fonları çıxarıldı. Açıq və tünd rejimdə rəng kontrastı, gradient vurğuları, sürətli əməliyyatlar və idarəetmə elementlərinin oxunaqlılığı yaxşılaşdırıldı.", "Public navigation was simplified and decorative icon backplates were removed. Color contrast in light and dark themes, gradient accents, quick actions and control readability were refined.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v4.0.0 · 27.11.2026</summary>
            <p className="mt-2">{t("Görüş idarəetməsi genişləndirildi: pasiyent təsdiqlənmiş vaxtı ləğv və ya dəyişə bilir, ilk görüş məlumatları və xatırlatma razılığı toplanır. Təqvim xatırlatmaları və yalnız administratorun təqdim etdiyi boş vaxtların seçilməsi tətbiq edildi.", "Appointment management expanded: patients can cancel or reschedule confirmed times, first-visit details and reminder consent are collected, calendar reminders were added, and booking is limited to time slots published by the administrator.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v3.0.0 · 26.11.2026</summary>
            <p className="mt-2">{t("Psixoloqun ictimai saytı istifadəyə verildi: xidmət və məlumat səhifələri, məqalələr, pasiyent nəticələri və görüş müraciətləri. Pasiyent kabineti Next.js üzərində yenidən quruldu, giriş və qeydiyyat Supabase ilə əlaqələndirildi, rezervasiya üçün hesab girişi tələb olundu. Şriftlər CDN-dən asılı olmadan saytda yerləşdirildi.", "The psychologist's public website launched with service and information pages, articles, patient results and appointment requests. The patient cabinet was rebuilt in Next.js, sign-in and registration were connected to Supabase, authenticated access was required for bookings, and fonts were self-hosted rather than loaded from a CDN.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v2.0.0 · 25.11.2026</summary>
            <p className="mt-2">{t("İlkin CM saytının quruluşu hazırlanıb statik çıxış və Vercel yerləşdirməsi üçün uyğunlaşdırıldı. Şriftlər lokal saxlanıldı, ilkin təqdimat səhifəsi PsyStat/CM Lab dizayn dilinə uyğunlaşdırıldı.", "The initial CM website structure was prepared and adapted for static output and Vercel deployment. Fonts were hosted locally, and the initial landing page was aligned with the PsyStat/CM Lab design language.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer font-medium">v0.1.0 · 08.11.2026 — Başlanğıc buraxılış</summary>
            <p className="mt-2">{t("CM saytının ilkin HTML strukturu yaradıldı, səhifə başlığı, loqo və footer Chinara Mammadova brendinə uyğunlaşdırıldı. Bu mərhələ sonrakı ictimai sayt və pasiyent kabinetinin başlanğıc nöqtəsi oldu.", "The initial HTML structure of the CM website was created, and the page title, logo and footer were aligned with the Chinara Mammadova brand. This became the starting point for the later public website and patient cabinet.")}</p>
          </details>
        </div>
      </DialogContent>
    </Dialog>
  </>
}
