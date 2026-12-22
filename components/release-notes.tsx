"use client"

import { useEffect, useRef, useState } from "react"
import { useLang } from "@/lib/psystat/i18n"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { WifiOff, X } from "lucide-react"

import { version } from "../package.json"
export function ReleaseNotes() {
  const {t} = useLang()
  const [offline,setOffline] = useState(false)
  const [notice,setNotice] = useState("")
  const [open,setOpen] = useState(false)
  const start = useRef<number|null>(null)
  useEffect(() => {
    setOffline(!navigator.onLine)
    const disconnected = () => setOffline(true)
    const connected = () => {
      setOffline(false)
      setNotice("online")
    }
    try {
      const prior = localStorage.getItem("cm:release")
      if (prior !== version) setNotice("release")
      localStorage.setItem("cm:release",version)
    } catch {}
    window.addEventListener("offline",disconnected)
    window.addEventListener("online",connected)
    return () => {
      window.removeEventListener("offline",disconnected)
      window.removeEventListener("online",connected)
    }
  },[])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(()=>setNotice(""),notice==="online"?3500:8500)
    return ()=>clearTimeout(id)
  },[notice])
  const title=t("Yeniliklər","What's new")
  return <>
    {(offline || notice) && <div role="status" className="cm-toast no-print fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-2xl border bg-popover px-4 py-2 text-sm text-popover-foreground shadow-xl lg:bottom-5">
      {offline ? <><WifiOff size={17}/>{t("İnternet bağlantısı yoxdur","You are offline")}</> :
        notice==="online" ? t("Bağlantı bərpa olundu","Back online") :
        <button className="min-h-10 font-medium" onClick={()=>{setOpen(true);setNotice("")}}>{title} · v{version}</button>}
      {!offline && <button className="grid size-10 place-items-center" onClick={()=>setNotice("")} aria-label={t("Bağla","Close")}><X size={16}/></button>}
    </div>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="min-h-10 rounded-lg px-2 hover:underline" aria-label={title+" v"+version}>v{version}</DialogTrigger>
      <DialogContent className="workspace-more-sheet max-h-[80dvh] overflow-y-auto text-left"
        onTouchStart={e=>{start.current=e.currentTarget.scrollTop<=0?e.touches[0].clientY:null}}
        onTouchEnd={e=>{if(start.current!==null && e.changedTouches[0].clientY-start.current>90)setOpen(false)}}>
        <DialogTitle>{title}</DialogTitle>
        <div className="grid gap-4 text-sm leading-6">
          <strong>v{version}</strong>
          <p>{t("Səhifə və xidmətləri menyudan axtarın. Sorğuda ilk cavabsız suala keçin, göndərməzdən əvvəl cavabları yoxlayıb dəyişin.","Search pages and services from the menu. Jump to the first unanswered question, review your answers and edit them before submitting.")}</p>
          <details className="border-t pt-3">
            <summary className="cursor-pointer">v5.0.0-beta.1</summary>
          <p>{t("Görüş üçün ən yaxın boş vaxtı seçin, e-poçt keçidi ilə daxil olun və məqalələri kabinetdə saxlayın.","Choose the next available time, sign in by email link and save articles in your account.")}</p>
          </details>
          <details className="border-t pt-3">
            <summary className="cursor-pointer">v4.2.0-beta.2</summary>
            <p className="mt-2">{t("Yeni menyu, dil və görünüş seçimləri.","New navigation, language and appearance settings.")}</p>
          </details>
        </div>
      </DialogContent>
    </Dialog>
  </>
}
