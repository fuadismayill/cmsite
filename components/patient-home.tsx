"use client"

import {useEffect,useState} from "react"
import {Bell} from "lucide-react"
import {Popover} from "@base-ui/react/popover"
import {useLang} from "@/lib/psystat/i18n"

export type Activity={key:string; time:string; title:string; href:string}

export function PatientHome({uid,name,completion,events}:{uid:string;name:string;completion:number;events:Activity[]}){
  const {t,lang}=useLang()
  const storage="cm:seen:"+uid
  const [seen,setSeen]=useState<string[]>([])
  const [hour,setHour]=useState(12)
  useEffect(()=>{
    setHour(new Date().getHours())
    try {setSeen(JSON.parse(localStorage.getItem(storage)??"[]"))} catch {}
  },[storage])
  const unread=events.filter(e=>!seen.includes(e.key)).length
  const greeting=hour<12?t("Sabahınız xeyir","Good morning"):hour<18?t("Günortanız xeyir","Good afternoon"):t("Axşamınız xeyir","Good evening")
  const words=name.trim().split(/\s+/)
  function mark(keys:string[]){
    const next=[...new Set([...keys,...seen])].slice(0,500)
    setSeen(next)
    try {localStorage.setItem(storage,JSON.stringify(next))} catch {}
  }
  return <section className="mb-6 flex items-center gap-3 rounded-3xl border bg-card/80 p-4 sm:gap-5 sm:p-6">
    <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-linear-to-br from-violet-200 to-cyan-100 font-semibold text-slate-900 sm:size-16">
      {words.slice(0,2).map(w=>w.charAt(0)).join("").toLocaleUpperCase(lang)}
    </span>
    <div className="grid min-w-0 flex-1 gap-2">
      <h2 className="cm-serif text-2xl [overflow-wrap:anywhere] sm:text-3xl">{greeting}{words[0]?", "+words[0]:""}</h2>
      <a href="#ilk-gorus" className="w-fit text-sm">{t("Profil","Profile")} · {completion}%</a>
      <progress aria-label={t("Profil","Profile")} value={completion} max="100" className="h-1.5 w-full max-w-64 accent-primary"/>
    </div>
    <Popover.Root>
      <Popover.Trigger className="relative grid size-11 shrink-0 place-items-center rounded-full border" aria-label={t("Oxunmamış bildirişlər","Unread notifications")+" · "+unread}>
        <Bell size={19}/>
        {unread>0&&<span className="absolute -right-1 -top-1 rounded-full bg-foreground px-1.5 text-xs text-background">{unread}</span>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="z-50" align="end" sideOffset={10}>
          <Popover.Popup className="cm-popover grid gap-3">
            <Popover.Title className="font-semibold">{t("Bildirişlər","Notifications")}</Popover.Title>
            {!events.length&&<p>{t("Hələ bildiriş yoxdur.","No notifications yet.")}</p>}
            {unread>0&&<button className="py-2 text-left text-primary" onClick={()=>mark(events.map(e=>e.key))}>{t("Hamısını oxunmuş say","Mark all as read")}</button>}
            {events.map(e=><Popover.Close key={e.key} nativeButton={false} render={<a href={e.href}/>} onClick={()=>mark([e.key])}
              className="grid gap-1 border-t pt-3 [overflow-wrap:anywhere]">
              <span className={seen.includes(e.key)?"":"font-semibold"}>{e.title}</span>
              <time className="text-xs text-muted-foreground">{new Date(e.time).toLocaleString(lang,{timeZone:"Asia/Baku"})}</time>
            </Popover.Close>)}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </section>
}
