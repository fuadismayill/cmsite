"use client"
import {useEffect,useState} from "react"
import {useLang} from "@/lib/psystat/i18n"
import {Surveys} from "./surveys"
import {database} from "@/lib/portal"
import {Button,buttonVariants} from "./ui/button"
import {Progress,type Entry} from "./progress-history"

const accountTools="cm-tools grid min-w-0 gap-4"
export function Countdown({date}:{date:string}){
 const {t}=useLang()
 const [now,set]=useState(0)
 useEffect(()=>{set(Date.now());const timer=setInterval(()=>set(Date.now()),30000);return()=>clearInterval(timer)},[])
 const minutes=Math.ceil((Date.parse(date)-now)/60000)
 if(!now||minutes<=0)return null
 return <p className="text-sm tabular-nums">{t("Görüşə qalır","Time remaining")} · {Math.floor(minutes/1440)} {t("gün","days")} {Math.floor(minutes/60)%24} {t("saat","h")} {minutes%60} {t("dəq","min")}</p>
}

export function GoogleCalendar({date}:{date:string}){
 const {t}=useLang()
 const stamp=new Date(date).toISOString().replace(/[-:]/g,"").split(".")[0]+"Z"
 const params=new URLSearchParams({action:"TEMPLATE",text:t("Görüş","Appointment"),dates:stamp+"/"+stamp,ctz:"Asia/Baku"})
 return <a className={buttonVariants({variant:"outline",size:"sm"})} href={"https://calendar.google.com/calendar/render?"+params} target="_blank" rel="noreferrer">Google Calendar</a>
}

export function Waitlist({email}:{email:string}){
 const {t}=useLang()
 const [joined,set]=useState<boolean|null>(null)
 const [busy,setBusy]=useState(false)
 const [error,fail]=useState(false)
 const [db]=useState(database)
 useEffect(()=>{let live=true;void db.auth.getUser().then(async({data})=>{
  if(!data.user)return
  const r=await db.from("care_waitlist").select("account_id").eq("account_id",data.user.id).maybeSingle()
  if(live){fail(!!r.error);set(!!r.data)}
 });return()=>{live=false}},[db])
 return <div className="grid gap-2 border-t pt-3 text-sm">
 <p>{joined?t("Gözləmə siyahısındasınız.","You are on the waitlist."):t("Uyğun vaxt yoxdur? Boş yer üçün əlaqə ünvanınızı göndərin.","No suitable time? Leave your email for an opening.")}</p>
 <Button variant="outline" disabled={joined===null||busy} onClick={async()=>{
  setBusy(true)
  const {data}=await db.auth.getUser()
  if(!data.user){fail(true);setBusy(false);return}
  const r=joined?await db.from("care_waitlist").delete().eq("account_id",data.user.id):await db.from("care_waitlist").insert({contact:email})
  if(!r.error||r.error.code==="23505")set(!joined)
  fail(!!r.error&&r.error.code!=="23505");setBusy(false)
 }}>{joined?t("Siyahıdan çıx","Leave waitlist"):t("Gözləmə siyahısına yazıl","Join waitlist")}</Button>
 {error&&<p role="alert">{t("Bağlantını yoxlayın.","Check your connection.")}</p>}</div>
}

export function Passkey({register=false}:{register?:boolean}){
 const {t}=useLang()
 const [message,show]=useState("")
 const [busy,set]=useState(false)
 return <div><Button type="button" className="w-full" disabled={busy} variant="outline" onClick={async()=>{
  set(true)
  try{
   const auth=database().auth
   const response=register?await auth.registerPasskey():await auth.signInWithPasskey()
   if(response.error)throw response.error
   show(t("Hazırdır","Done"))
  }catch{show(t("Giriş açarı əlçatan deyil və ya əməliyyat dayandırıldı. E-poçtla girişdən istifadə edə bilərsiniz.","Passkey unavailable or cancelled. Email sign-in is available."))}
  finally{set(false)}
 }}>{register?t("Giriş açarı yarat","Create passkey"):t("Giriş açarı ilə daxil ol","Use a passkey")}</Button>
 <p role="status" className="text-sm">{message}</p></div>
}

type Session={device:string|null;started:string;current_device:boolean}
export function Care({uid,events}:{uid:string;events:string[]}){
 const {t,lang}=useLang()
 const [db]=useState(database)
 const [items,setItems]=useState<Entry[]>([])
 const [answers,setAnswers]=useState<Record<string,string>>({})
 const [sessions,setSessions]=useState<Session[]>([])
 const [history,setHistory]=useState<{device:string;created_at:string}[]>([])
 const [revision,refresh]=useState(0)
 const [message,show]=useState("")
 const [busy,setBusy]=useState(false)
 const error=t("Əməliyyat alınmadı. Bağlantını yoxlayın.","Operation failed. Check the connection.")
 useEffect(()=>{
  let active=true
  async function load(){
   const [entries,devices]=await Promise.all([db.from("care_items").select("*,portal_patients!inner(account_id),care_answers(answer)").eq("portal_patients.account_id",uid).eq("visible",true).neq("kind","note").order("created_at",{ascending:false}),db.rpc("care_sessions")])
   const log=await db.from("care_logins").select("device,created_at").eq("account_id",uid).order("created_at",{ascending:false}).limit(20)
   if(!active)return
   if(entries.error||devices.error||log.error)show(error)
   setSessions(devices.data??[]);setHistory(log.data??[])
   setItems(entries.data??[])
   setAnswers(Object.fromEntries((entries.data??[]).map(e=>[e.id,e.care_answers?.answer??e.care_answers?.[0]?.answer])))
  }
  void load()
  const focus=()=>void load()
  window.addEventListener("focus",focus)
  return()=>{active=false;window.removeEventListener("focus",focus)}
 },[db,uid,revision,error])
 const date=(s:string)=>new Date(s).toLocaleString(lang)
 const device=(s:string|null)=>s?.match(/iPhone|iPad|Android|Windows|Macintosh|Linux/i)?.[0]??t("Cihaz","Device")
 return <div className={accountTools}>
 <Surveys key={uid} assigned/>
 <Progress items={items}/>
 <details><summary className="cursor-pointer font-semibold">{t("Bildirişlər","Notifications")} · {events.length+items.length}</summary>
 <ul className="mt-2 grid gap-2 text-sm">{[...events,...items.map(i=>date(i.created_at)+" · "+i.title)].map((e,i)=><li key={i}>{e}</li>)}</ul></details>
 {items.filter(i=>i.kind!=="score"||i.body).map(i=><details key={i.id} className="border-t pt-3">
 <summary className="cursor-pointer">{i.kind==="survey"?t("Sorğu","Survey"):t("Paylaşıldı","Shared")} · {i.title} {answers[i.id]&&"✓"}</summary>
 <div className="mt-3 grid gap-2"><p className="whitespace-pre-wrap break-words">{i.body}</p>
 {i.due_at&&<time>{date(i.due_at)}</time>}
 {i.kind==="homework"&&(i.completed_at?<p>✓ {date(i.completed_at)}</p>:<Button disabled={busy} onClick={async()=>{
   setBusy(true)
   const r=await db.rpc("finish_homework",{target:i.id})
   setBusy(false)
   show(r.error?error:t("Tapşırıq tamamlandı","Homework completed"))
   refresh(n=>n+1)
 }}>{t("Tapşırığı tamamladım","Mark as complete")}</Button>)}
 {i.kind==="document" && <a className="underline" download={i.title+".txt"} href={"data:text/plain;charset=utf-8,"+encodeURIComponent(i.body)}>{t("Sənədi endir","Download document")}</a>}
 {i.kind==="survey" && (answers[i.id]?<p className="whitespace-pre-wrap border-l-2 pl-4">{answers[i.id]}</p>:<form className="grid gap-2" onSubmit={async e=>{
  e.preventDefault()
  setBusy(true)
  const answer=String(new FormData(e.currentTarget).get("answer")).trim()
  const r=await db.from("care_answers").insert({item_id:i.id,answer})
  setBusy(false);show(r.error?error:t("Cavab göndərildi.","Response submitted."));refresh(n=>n+1)
 }}><textarea name="answer" required maxLength={5000} className="border-b bg-transparent py-3" placeholder={t("Cavablarınız","Your answers")}/><Button disabled={busy}>{t("Göndər","Submit")}</Button></form>)}</div></details>)}
 <Privacy key={"privacy"+uid} uid={uid}/>
 <details className="border-t pt-3"><summary className="cursor-pointer font-semibold">{t("Cihazlar və təhlükəsizlik","Devices & security")}</summary>
 <div className="mt-3 grid gap-2 text-sm"><Passkey register/>
 {sessions.map((s,i)=><p key={i}>{device(s.device)} · {date(s.started)} {s.current_device&&t("· Bu cihaz","· This device")}</p>)}
 <Button variant="outline" disabled={busy} onClick={async()=>{setBusy(true);const r=await db.auth.signOut({scope:"others"});show(r.error?error:t("Digər sessiyalar bağlandı.","Other sessions signed out."));refresh(n=>n+1);setBusy(false)}}>{t("Digər cihazlardan çıx","Sign out other devices")}</Button>
 <strong>{t("Kabinetə giriş tarixçəsi","Cabinet sign-in history")}</strong>
 {history.map((h,i)=><p key={i}>{device(h.device)} · {date(h.created_at)}</p>)}</div></details>
 <p role="status">{message}</p></div>
}

function Privacy({uid}:{uid:string}){
  const {t}=useLang()
  const [db]=useState(database)
  const [pending,setPending]=useState<boolean|null>(null)
  const [message,setMessage]=useState("")
  const [busy,setBusy]=useState(false)
  const issue=t("Sorğu alınmadı. Yenidən cəhd edin.","Request failed. Try again.")
  useEffect(()=>{
    void db.from("privacy_requests").select("account_id").eq("account_id",uid).maybeSingle().then(r=>{
      if(r.error)setMessage(issue)
      else setPending(Boolean(r.data))
    })
  },[db,uid,issue])
  async function download(){
    setBusy(true)
    setMessage("")
    const r=await db.rpc("portal_my_export")
    setBusy(false)
    if(r.error){setMessage(issue);return}
    const a=document.createElement("a")
    a.href=URL.createObjectURL(new Blob([JSON.stringify(r.data,null,2)],{type:"application/json"}))
    a.download="CM.json"
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  async function request(){
    if(!pending&&!confirm(t("Məlumatlarınızın silinməsi üçün müraciət göndərilsin?","Request deletion of your data?")))return
    setBusy(true)
    const r=pending?await db.from("privacy_requests").delete().eq("account_id",uid):await db.from("privacy_requests").insert({account_id:uid})
    setBusy(false)
    if(!r.error)setPending(!pending)
    setMessage(r.error?issue:"")
  }
  return <details><summary className="cursor-pointer font-semibold">{t("Məxfilik","Privacy")}</summary>
    <div className="mt-3 grid gap-3">
      <Button variant="outline" disabled={busy} onClick={download}>{t("Kabinet məlumatlarını endir","Download portal data")}</Button>
      {pending&&<p>{t("Silinmə müraciəti baxışdadır.","Deletion request pending review.")}</p>}
      <Button variant="outline" disabled={busy||pending===null} onClick={request}>{pending?t("Müraciəti geri götür","Withdraw request"):t("Silinmə üçün müraciət et","Request deletion")}</Button>
      <p role="status">{message}</p>
    </div>
  </details>
}
