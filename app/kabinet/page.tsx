"use client";
import {Bookmarks} from "@/components/reading"
import {PatientHome} from "@/components/patient-home"
import {Care,Passkey,Countdown,GoogleCalendar} from "@/components/care"
import { useEffect, useState, type FormEvent } from "react";
import { SocialLogin } from "@/components/social-login";
import { Eye, EyeOff, CalendarDays, UserRound, Bell, LogOut, RefreshCw, ChevronDown, ClipboardCheck, Clock, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Popover } from "@base-ui/react/popover";
import type { User } from "@supabase/supabase-js";
import { database } from "@/lib/portal";
import { Screen, Panel, fieldStyle } from "@/components/portal-content";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/psystat/i18n";
import { TurnstileCaptcha } from "@/components/turnstile-captcha";
type Result = {
  id: string;
  title: string;
  explanation: string;
  published_at: string;
};
type Visit = {
  id: string;
  status: string;
  scheduled_at: string | null;
  reschedule_at: string | null;
  requested_at: string;
};
type Cabinet = { owner: string; results: Result[]; visits: Visit[] };
export default function Account() {
  const { t, lang } = useLang();
  const [user, setUser] = useState<User | null | undefined>(),
    [record, setRecord] = useState<Cabinet | null>(null),
    [visible, setVisible] = useState(false),

    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [reload, refresh] = useState(0);
  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1));
    const query = new URLSearchParams(location.search);
    const failed = hash.has("error") || query.has("error");
    if (failed) {
      setMessage("callback");
      history.replaceState(null, "", "/kabinet");
    }
    const { data } = database().auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
      // PKCE returns a short-lived authorization code, never bearer tokens.
      // Remove OAuth artifacts once Supabase has processed the callback.
      if (session && (new URLSearchParams(location.search).has("code") || location.hash.includes("access_token="))) {
        const clean = new URL(location.href);
        clean.searchParams.delete("code");
        clean.hash = "";
        history.replaceState(null, "", clean.pathname + clean.search);
      }
    });
    const focus = () => refresh((n) => n + 1);
    window.addEventListener("focus", focus);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("focus", focus);
    };
  }, []);
  const [magic,setMagic] = useState(false)
  const [captchaToken,setCaptchaToken] = useState("")
  const [captchaReset,setCaptchaReset] = useState(0)
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""
  async function emailLogin(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if(busy)return
    const email=String(new FormData(event.currentTarget).get("email")).trim()
    if (!captchaToken) { setMessage("captcha"); return; }
    setBusy(true)
    try {
      const {error}=await database().auth.signInWithOtp({
        email,options:{shouldCreateUser:false,emailRedirectTo:"https://chinaramammadova.com/kabinet",captchaToken}
      })
      if(error?.status===429)setMessage("limit")
      else if(error && (!error.status || error.status>=500))setMessage("error")
      else {
        if(params.get("next")==="gorus")sessionStorage.setItem("cm-oauth",JSON.stringify({booking:true,started:Date.now()}))
        setMessage("link")
      }
    } catch {setMessage("error")} finally {setCaptchaToken("");setCaptchaReset(n=>n+1);setBusy(false)}
  }
  const [recipient,setRecipient]=useState("");
  const params = useSearchParams();
  const registration = params.get("mode") === "register";
  function switchMode() {
    const url = new URL(location.href);
    if (registration) url.searchParams.delete("mode");
    else url.searchParams.set("mode", "register");
    history.replaceState(null, "", url.pathname + url.search);
    setMagic(false);
    setVisible(false);
    setMessage("");
    setCaptchaToken("");
    setCaptchaReset(n => n + 1);
  }
  useEffect(() => { setVisible(false); setCaptchaToken(""); setCaptchaReset(n => n + 1); }, [registration]);
  const uid = user?.id;
  useEffect(() => {
    let active = true;
    if (!uid) {
      setRecord(null);
      return;
    }
    async function read(owner: string) {
      const db = database(),
        token = sessionStorage.getItem("patientInvitation");
      if (token) {
        const r = await db.rpc("portal_accept_invitation", { token });
        if (!active) return;
        if (r.error) throw r.error;
        if (r.data) sessionStorage.removeItem("patientInvitation");
      }
      const profile = await db
        .from("portal_patients")
        .select("id")
        .eq("account_id", owner)
        .maybeSingle();
      if (profile.error) throw profile.error;
      const [results, visits] = await Promise.all([
        profile.data
          ? db
              .from("portal_results")
              .select("id,title,explanation,published_at")
              .eq("patient_id", profile.data.id)
              .order("published_at", { ascending: false })
          : { data: [], error: null },
        db
          .from("portal_bookings")
          .select("id,status,requested_at,scheduled_at,reschedule_at")
          .eq("account_id", owner)
          .order("created_at", { ascending: false }),
      ]);
      if (results.error || visits.error) throw Error();
      if (active) {
        setRecord({
          owner,
          results: results.data ?? [],
          visits: visits.data ?? [],
        });
        setMessage(token && !profile.data ? "invite" : "");
      }
    }
    read(uid).catch(() => {
      if (active) setMessage("load");
    });
    return () => {
      active = false;
    };
  }, [uid, reload]);
  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget,
      data = new FormData(form),
      email = String(data.get("email")).trim(),
      password = String(data.get("password"));
    setRecipient(email);
    if (!captchaToken) { setMessage("captcha"); return; }
    setBusy(true);
    setMessage("");
    try {
      const auth = database().auth,
        r = registration
          ? await auth.signUp({
              email,
              password,
              options: {
                data: { portal: "patient" },
                emailRedirectTo: "https://chinaramammadova.com/kabinet",
                captchaToken,
              },
            })
          : await auth.signInWithPassword({ email, password, options: { captchaToken } });
      if(r.error){setCaptchaToken("");setCaptchaReset(n=>n+1);setMessage(r.error.status===429?'limit':r.error.code==='email_not_confirmed'?'confirm':r.error.code==='weak_password'?'weak':r.error.code==='invalid_credentials'?'credentials':'error');return}
      setCaptchaToken("");
      setCaptchaReset(n => n + 1);
      form.reset();
      if (!r.data.session) setMessage("confirm");
    } catch {
      setMessage("error");
    } finally {
      setBusy(false);
    }
  }
  const messages: Record<string, string> = {
    link:t("Bu e-poçtla hesabınız varsa, göndərilən giriş keçidini açın. Spam qovluğunu da yoxlayın.","If you have an account, open the sign-in link in your email. Check spam too."),
    captcha:t("Davam etmək üçün əvvəlcə Cloudflare CAPTCHA təsdiqini tamamlayın.","Complete the Cloudflare CAPTCHA before continuing."),
    callback: t("Giriş tamamlanmadı. Yenidən cəhd edin və ya e-poçtla daxil olun.", "Sign-in was not completed. Try again or use email."),
    intake_saved:t("İlk görüş məlumatları saxlanıldı.","First visit details saved."),
    credentials:t("E-poçtu və şifrəni yoxlayıb yenidən daxil olun.","Check your email and password and sign in again."),
    limit:t("E-poçt göndərmə limitinə çatılıb. Bir müddət sonra yenidən yoxlayın.","Email rate limit reached. Try again later."),
    weak:t("Daha güclü şifrə seçin.","Choose a stronger password."),
    error: t(
      "Əməliyyat alınmadı. Məlumatları yoxlayıb yenidən cəhd edin.",
      "Please check your details and try again.",
    ),
    confirm: t(
      "Təsdiq məktubunu açın, sonra hesabınıza daxil olun.",
      "Open the confirmation email and then sign in.",
    ),
    load: t(
      "Məlumat yüklənmədi. Yenilə düyməsini seçin.",
      "Unable to load data. Select Refresh to try again.",
    ),
    invite: t(
      "Dəvəti və daxil olduğunuz e-poçtu yoxlayın.",
      "Check the invitation and the email address you signed in with.",
    ),
  };
  async function resend(){
    setBusy(true);
    try{const {error}=await database().auth.resend({type:"signup",email:recipient,options:{emailRedirectTo:"https://chinaramammadova.com/kabinet"}});setMessage(error?(error.status===429?"limit":"error"):"resent")}catch{setMessage("error")}finally{setBusy(false)}
  }
  const confirmation=message==="confirm"||message==="resent";
  const notice=message&&<div role={confirmation||message==="link"||message==="intake_saved"?"status":"alert"} className={"cm-notice "+(confirmation||message==="link"||message==="intake_saved"?"":"cm-error")}><strong>{confirmation?t("E-poçtunuzu təsdiqləyin","Confirm your email"):message==="link"?t("E-poçtunuzu yoxlayın","Check your email"):message==="intake_saved"?t("Hazırdır","Saved"):t("Diqqət","Please check")}</strong><p>{confirmation?<>{recipient} · {t("Təsdiq məktubundakı düyməni açın. Məktubu görmürsünüzsə, Spam qovluğunu yoxlayın.","Open the button in the confirmation email. Check your spam folder if it is missing.")}</>:messages[message]}</p>{confirmation&&<Button variant="outline" disabled={busy} onClick={resend}>{message==="resent"?t("Yenidən göndərildi","Sent again"):t("Məktubu yenidən göndər","Resend email")}</Button>}</div>;
  const [change,setChange]=useState<{id:string;slots:string[]}|null>(null);
  async function openChange(id:string){
    setBusy(true);
    try{const {data,error}=await database().rpc("portal_open_slots");if(error)throw error;setChange({id,slots:(data as {starts_at:string}[]).map(r=>r.starts_at)});}
    catch{setMessage("error")}finally{setBusy(false)}
  }
  async function requestChange(id:string,target:string){
    if(busy||!target)return;
    setBusy(true);
    try{const {data,error}=await database().rpc("portal_request_reschedule",{booking:id,target});if(error||!data)throw Error();setChange(null);refresh(n=>n+1);}
    catch{setMessage("error")}finally{setBusy(false)}
  }
  const [intake,setIntake]=useState<{full_name:string;contact_preference:string;phone:string|null;visit_format:string|null;first_visit:boolean|null;email_reminders:boolean}|null|undefined>();
  useEffect(()=>{
    let active=true;
    setIntake(undefined);
    if(uid)void database().from("portal_intake").select("full_name,contact_preference,phone,visit_format,first_visit,email_reminders").eq("account_id",uid).maybeSingle().then(({data,error})=>{if(active){if(error)setMessage("error");else setIntake(data)}});
    return ()=>{active=false};
  },[uid]);
  async function saveIntake(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||!uid)return;
    const form=new FormData(event.currentTarget);
    const entry={full_name:String(form.get("name")).trim(),contact_preference:String(form.get("preference")),phone:String(form.get("phone")??"").trim()||null,visit_format:String(form.get("format")??"")||null,first_visit:form.get("first_visit")===""?null:form.get("first_visit")==="yes",email_reminders:form.get("email_reminders")==="on"};
    setBusy(true);
    try{
      const db=database();
      const existing=await db.from("portal_intake").select("account_id").eq("account_id",uid).maybeSingle();
      if(existing.error)throw existing.error;
      const response=existing.data?await db.from("portal_intake").update(entry).eq("account_id",uid):await db.from("portal_intake").insert(entry);
      if(response.error)throw response.error;
      setIntake(entry);
      setMessage("intake_saved");
    }catch{setMessage("error")}finally{setBusy(false)}
  }
  async function cancelVisit(id:string) {
    if(busy||!window.confirm(t("Bu görüş ləğv edilsin?","Cancel this appointment?")))return;
    setBusy(true);
    try {
      const {data,error}=await database().rpc("portal_cancel_booking",{booking:id});
      if(error||!data){setMessage("error");return}
      setRecord(previous=>previous&&({...previous,visits:previous.visits.map(visit=>visit.id===id?{...visit,status:"cancelled"}:visit)}));
      refresh(n=>n+1);
    } catch { setMessage("error"); } finally { setBusy(false); }
  }
  function addToCalendar(visit: Visit) {
    const stamp=(value:string)=>new Date(value).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
    const text=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CM//Appointments//EN","BEGIN:VEVENT",
      "UID:"+visit.id+"@chinaramammadova.com","DTSTAMP:"+stamp(new Date().toISOString()),
      "DTSTART:"+stamp(visit.scheduled_at??visit.requested_at),"SUMMARY:"+t("Görüş","Appointment"),"BEGIN:VALARM","TRIGGER:-PT1H","ACTION:DISPLAY","DESCRIPTION:"+t("Görüş xatırlatması","Appointment reminder"),"END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\\r\\n");
    const url=URL.createObjectURL(new Blob([text],{type:"text/calendar;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url; link.download="gorus.ics"; link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const states: Record<string, string> = {
    requested: t("Baxılır", "Pending"),
    confirmed: t("Təsdiqləndi", "Confirmed"),
    proposed: t("Yeni vaxt təklif edildi", "New time proposed"),
    cancelled: t("Ləğv edildi", "Cancelled"),
    declined: t("Qəbul edilmədi", "Declined"),
  };
  const date = (s: string) =>
    new Date(s).toLocaleString(lang === "az" ? "az-AZ" : "en-GB");
  const own = uid && record?.owner === uid ? record : null;
  const start = (v:Visit)=>Date.parse(v.scheduled_at??v.requested_at)
  const now = Date.now()
  const timeline=own?.visits.slice().sort((a,b)=>{
    const futureA=start(a)>=now, futureB=start(b)>=now
    if(futureA!==futureB)return futureA?-1:1
    return futureA?start(a)-start(b):start(b)-start(a)
  })??[]
  const activity=[
    ...(own?.results??[]).map(r=>({key:r.id+r.published_at,time:r.published_at,title:r.title,href:"#neticeler"})),
    ...timeline.map(v=>({key:v.id+v.status+(v.scheduled_at??v.requested_at)+(v.reschedule_at??""),time:v.scheduled_at??v.requested_at,title:t("Görüş","Appointment")+" · "+states[v.status],href:"#gorus-"+v.id}))
  ].sort((a,b)=>Date.parse(b.time)-Date.parse(a.time))
  const nextVisit=own?.visits.filter(visit=>["confirmed","requested","proposed"].includes(visit.status)&&new Date(visit.scheduled_at??visit.requested_at).getTime()>Date.now()).sort((a,b)=>Date.parse(a.scheduled_at??a.requested_at)-Date.parse(b.scheduled_at??b.requested_at))[0];
  useEffect(() => {
    if (user === undefined) return;
    const saved = sessionStorage.getItem("cm-oauth");
    sessionStorage.removeItem("cm-oauth");
    if (!uid) return;
    let booking = new URLSearchParams(location.search).get("next") === "gorus";
    if (saved) {
      try {
        const attempt = JSON.parse(saved);
        booking ||= attempt.booking === true && Date.now() - attempt.started < 15 * 60_000;
      } catch { /* Ignore invalid session data. */ }
    }
    const article = new URLSearchParams(location.search).get("article")
    if (booking) location.replace("/gorus");
    else if(article && /^[a-f0-9-]{36}$/i.test(article))location.replace("/meqaleler/"+article)
  }, [user, uid]);
  return (
    <Screen
      title={t("Şəxsi kabinet", "My account")}
      description={
        user
          ? (user.email ?? "")
          : t(
              "Nəticələrinizi və görüş sorğularınızı izləmək üçün daxil olun.",
              "Sign in to view your results and appointment requests.",
            )
      }
    >
      {user === undefined ? (
        <p role="status">{t("Yüklənir…", "Loading…")}</p>
      ) : user ? (
        <>
          <PatientHome key={user.id} uid={user.id} name={intake?.full_name||user.email?.split("@")[0]||"CM"}
            completion={[user.email,intake?.full_name,intake?.contact_preference,intake?.visit_format,intake?.first_visit!=null].filter(Boolean).length*20}
            events={activity}/>
          <div className="cm-toolbar">
            <Link href="/gorus" className={buttonVariants()}><CalendarDays/>{t("Yeni görüş","New appointment")}</Link>
            <Popover.Root>
              <Popover.Trigger className="cm-menu-button inline-flex"><UserRound size={16}/>{t("Hesab","Account")}<ChevronDown size={14}/></Popover.Trigger>
              <Popover.Portal>
                <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
                  <Popover.Popup className="cm-popover cm-account-menu">
                    <Popover.Title className="mb-2 truncate font-medium">{user.email}</Popover.Title>
                    <Popover.Close onClick={()=>refresh(n=>n+1)}><RefreshCw/>{t("Yenilə","Refresh")}</Popover.Close>
                    <Popover.Close onClick={async()=>{
                      const r=await database().auth.signOut({scope:"local"})
                      setMessage(r.error?"error":"")
                    }}><LogOut/>{t("Çıxış","Sign out")}</Popover.Close>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          </div>
          {nextVisit&&<section className="cm-focus-card cm-upcoming">
            <div className="grid gap-2">
              <h2 className="cm-kicker">{t("Növbəti görüş","Next appointment")}</h2>
              <p className="cm-serif text-3xl">{date(nextVisit.scheduled_at??nextVisit.requested_at)}</p>
              <p className="text-sm font-medium">{states[nextVisit.status]}</p>
              {nextVisit.status==="confirmed"&&<Countdown date={nextVisit.scheduled_at??nextVisit.requested_at}/>}
            </div>
            <a className={buttonVariants({variant:"outline"})} href={"#gorus-"+nextVisit.id}>{t("Görüşə bax","View appointment")}<ArrowUpRight/></a>
          </section>}
          <nav aria-label={t("Kabinet bölmələri","Account sections")} className="cm-jumps">
            <a href="#neticeler"><ClipboardCheck/>{t("Nəticələrim","My results")}</a>
            <a href="#gorusler"><CalendarDays/>{t("Görüşlərim","Appointments")}</a>
            <a href="#ilk-gorus"><UserRound/>{t("İlk görüş","First visit")}</a>
            <a href="#hesab"><Bell/>{t("Bildirişlər və hesab","Activity and account")}</a>
          </nav>
          <Bookmarks key={user.id} uid={user.id}/>
          <div className="cm-account">
            <section id="neticeler" className="min-w-0 scroll-mt-36"><Panel title={t("Nəticələrim", "My results")}>
              {own?.results.length ? own.results.map(r => (
                <details key={r.id} className="group border-b pb-4 last:border-0 last:pb-0">
                  <summary className="flex cursor-pointer list-none items-center gap-3 py-1 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                    <span className="shrink-0 text-muted-foreground"><ClipboardCheck size={20} aria-hidden="true"/></span>
                    <span className="grid min-w-0 flex-1 gap-1">
                      <strong className="break-words">{r.title}</strong>
                      <time dateTime={r.published_at} className="text-xs text-muted-foreground">{date(r.published_at)}</time>
                    </span>
                    <ChevronDown size={17} aria-hidden="true" className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"/>
                  </summary>
                  <div className="portal-enter pt-5 sm:pl-8">
                    <p className="text-xs font-semibold text-primary">{t("Nəticə və izah","Result and explanation")}</p>
                    <p className="mt-2 whitespace-pre-wrap break-words leading-6 text-muted-foreground">{r.explanation}</p>
                  </div>
                </details>
              )) : own ? (
                <div className="grid justify-items-start gap-2 leading-7">

                  <strong>{t("Hələ nəticə paylaşılmayıb","No results yet")}</strong>
                  <p className="text-sm text-muted-foreground">{t("Psixoloqun paylaşdığı nəticələr və izahlar burada görünəcək.","Results and explanations shared by your psychologist will appear here.")}</p>
                </div>
              ) : <p role="status" className="text-muted-foreground">{t("Yüklənir…","Loading…")}</p>}
            </Panel></section>
            <section id="gorusler" className="min-w-0 scroll-mt-24">
              <Panel title={t("Görüşlərim","My appointments")}>
                {timeline.length ? timeline.map((v,index) => {
                  const when = v.scheduled_at ?? v.requested_at;
                  const day = new Date(when);
                  const locale = lang === "az" ? "az-AZ" : "en-GB";
                  const tone = v.status === "confirmed" ? "text-emerald-800 dark:text-emerald-300" : v.status === "declined" ? "text-destructive" : "text-primary";
                  return (
                    <article key={v.id} id={"gorus-"+v.id} className="relative scroll-mt-36 grid grid-cols-[auto_minmax(0,1fr)] gap-4 border-l pb-5 pl-4 before:absolute before:-left-1 before:top-2 before:size-2 before:rounded-full before:bg-primary">
                      {(index===0 || (start(timeline[index-1])>=now && start(v)<now)) && <h3 className="col-span-2 text-sm font-semibold">{start(v)>=now?t("Qarşıdakı görüşlər","Upcoming"):t("Keçmiş görüşlər","Past")}</h3>}
                      <time dateTime={when} className="grid min-w-14 content-start justify-items-center border-r pr-4">
                        <span className="cm-serif text-4xl">{day.getDate()}</span>
                        <span className="mt-1 text-xs font-medium">{day.toLocaleDateString(locale,{month:"short"})}</span>
                      </time>
                      <div className="grid min-w-0 grid-cols-1 justify-items-start gap-2">
                        <strong className={"text-sm "+tone}>{states[v.status] ?? v.status}</strong>
                        <span className="flex items-start gap-2 text-sm text-muted-foreground"><Clock size={16} className="mt-0.5 shrink-0" aria-hidden="true"/>{date(when)}</span>
                        {v.reschedule_at&&v.status==="confirmed"&&<p className="text-xs text-muted-foreground">{t("Dəyişiklik təsdiq gözləyir","Time change pending")} · {date(v.reschedule_at)}</p>}
                        {day.getTime()>Date.now()&&["requested","confirmed","proposed"].includes(v.status)&&
                          <details className="cm-visit-actions">
                            <summary>{t("Görüşü idarə et","Manage appointment")} <ChevronDown size={16}/></summary>
                            <div className="grid min-w-0 gap-3 pt-3">
                              {v.status==="confirmed"&&<>
                          <Button variant="outline" size="sm" disabled={busy} onClick={()=>change?.id===v.id?setChange(null):void openChange(v.id)}>{change?.id===v.id?t("Bağla","Close"):t("Vaxtı dəyiş","Reschedule")}</Button>
                          {change?.id===v.id && <form className="grid gap-2" onSubmit={e=>{e.preventDefault();void requestChange(v.id,String(new FormData(e.currentTarget).get("target")??""))}}>
                            {change.slots.length ? <><label className="grid gap-1 text-sm">{t("Yeni saat · Bakı vaxtı","New time · Baku time")}<select required name="target" defaultValue="" className="min-w-0 max-w-full bg-transparent"><option value="" disabled>{t("Saatı seçin","Choose a time")}</option>{change.slots.map(slot=><option key={slot} value={slot}>{new Date(slot).toLocaleString(lang,{timeZone:"Asia/Baku"})}</option>)}</select></label><Button type="submit" disabled={busy}>{t("Dəyişiklik sorğusu göndər","Request time change")}</Button></>:<p className="text-sm">{t("Boş saat yoxdur.","No available times.")}</p>}
                          </form>}
                                <div className="flex flex-wrap gap-2">
                                  <Button variant="outline" size="sm" onClick={()=>addToCalendar(v)}>Apple Calendar (.ics)</Button>
                                  <GoogleCalendar date={when}/>
                                  <a className={buttonVariants({variant:"outline",size:"sm"})} target="_blank" rel="noreferrer" href={"https://outlook.live.com/calendar/0/deeplink/compose?"+new URLSearchParams({subject:t("Görüş","Appointment"),startdt:new Date(when).toISOString(),enddt:new Date(when).toISOString()})}>Outlook</a>
                                </div>
                              </>}
                              <Button variant="ghost" className="justify-self-start text-destructive" size="sm" disabled={busy} onClick={()=>cancelVisit(v.id)}>{t("Görüşü ləğv et","Cancel appointment")}</Button>
                            </div>
                          </details>}
                        {v.status==="proposed" && v.scheduled_at && <p className="text-xs text-muted-foreground">{t("İlk seçiminiz","Originally requested")} · {date(v.requested_at)}</p>}
                      </div>
                    </article>
                  );
                }) : own ? (
                  <div className="grid justify-items-start gap-2 leading-7">

                    <strong>{t("Hələ görüş sorğunuz yoxdur","No appointments yet")}</strong>
                    <Link href="/gorus" className={buttonVariants({variant:"outline"})}>{t("Görüş üçün müraciət","Request an appointment")}<ArrowUpRight aria-hidden="true"/></Link>
                  </div>
                ) : <p role="status" className="text-muted-foreground">{t("Yüklənir…","Loading…")}</p>}
              </Panel>
            </section>
          <section id="ilk-gorus" className="scroll-mt-36"><Panel title={t("İlk görüş məlumatları","First visit details")}>
            <p className="text-sm text-muted-foreground">{t("Psixoloqun görüş barədə sizinlə əlaqə saxlaması üçün.","Help your psychologist contact you about your appointment.")}</p>
            {intake===undefined?<p role="status">{t("Məlumatlar yüklənir…","Loading details…")}</p>:<form key={uid} onSubmit={saveIntake} className="grid gap-5 sm:grid-cols-2">
              <label className={fieldStyle}>{t("Ad və soyad","Full name")}<Input name="name" defaultValue={intake?.full_name??""} autoComplete="name" required minLength={2} maxLength={120}/></label>
              <label className={fieldStyle}>{t("Əlaqə üsulu","Contact method")}<select className="min-w-0 max-w-full bg-transparent" name="preference" defaultValue={intake?.contact_preference??"email"}><option value="email">{t("E-poçt","Email")}</option><option value="phone">{t("Telefon","Phone")}</option></select></label>
              <label className={fieldStyle}>{t("Telefon (telefonla əlaqə üçün)","Phone (for phone contact)")}<Input name="phone" defaultValue={intake?.phone??""} type="tel" autoComplete="tel" minLength={5} maxLength={40}/></label>
              <label className={fieldStyle}>{t("Görüş formatına üstünlük","Preferred appointment format")}<select className="min-w-0 max-w-full bg-transparent" name="format" defaultValue={intake?.visit_format??""}><option value="">{t("Seçilməyib","Not selected")}</option><option value="online">{t("Onlayn","Online")}</option><option value="in_person">{t("Üz-üzə","In person")}</option><option value="either">{t("Hər ikisi uyğundur","Either")}</option></select></label>
              <label className={fieldStyle}>{t("Bu, Çinarə ilə ilk görüşünüzdür?","Is this your first appointment with Chinara?")}<select className="min-w-0 max-w-full bg-transparent" name="first_visit" defaultValue={intake?.first_visit==null?"":intake.first_visit?"yes":"no"}><option value="">{t("Seçilməyib","Not selected")}</option><option value="yes">{t("Bəli","Yes")}</option><option value="no">{t("Xeyr","No")}</option></select></label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="email_reminders" defaultChecked={intake?.email_reminders}/>{t("Görüş üçün e-poçt xatırlatması almaq istəyirəm","I want to receive appointment reminders by email")}</label>
              <Button type="submit" disabled={busy}>{t("Məlumatları saxla","Save details")}</Button>
            </form>}
          </Panel></section>
          <section id="hesab" className="scroll-mt-24"><Panel title={t("Bildirişlər və hesab","Activity and account")}>
            <Care key={user.id} uid={user.id} events={[...(own?.results??[]).map(i=>date(i.published_at)+" · "+i.title),...(own?.visits??[]).map(v=>date(v.scheduled_at??v.requested_at)+" · "+states[v.status])]}/>
          </Panel></section>
          </div>
        </>
      ) : (
        <div className="cm-columns">
          <div className="cm-focus-card cm-auth">
          <Panel
            title={
              registration
                ? t("Qeydiyyat", "Create account")
                : t("Hesaba giriş", "Sign in")
            }
          >
            {notice}
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-b pb-4 text-sm">
              {registration?t("Hesabınız var?","Already registered?"):t("İlk dəfə buradasınız?","New here?")}
              <button type="button" disabled={busy} className="cm-text-link" onClick={switchMode}>{registration?t("Daxil ol","Sign in"):t("Qeydiyyatdan keç","Create an account")} <ArrowUpRight className="inline size-4" aria-hidden/></button>
            </div>
            <SocialLogin disabled={busy}/>
            <TurnstileCaptcha siteKey={siteKey} resetKey={captchaReset} onVerify={setCaptchaToken} onReset={() => setCaptchaToken("")}/>
            <form key={String(registration)} className="grid gap-4" onSubmit={magic&&!registration?emailLogin:authenticate}>
              <label className={fieldStyle}>
                {t("E-poçt", "Email")}
                <Input
                  className="h-11"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                />
              </label>
              {(!magic || registration) && <div className={fieldStyle}>
                <label htmlFor="account-password">{t("Şifrə", "Password")}</label>
                <div className="relative">
                  <Input id="account-password" className="h-11 pr-12" name="password"
                    type={visible ? "text" : "password"}
                    autoComplete={registration ? "new-password" : "current-password"}
                    required />
                  <button type="button" className="absolute inset-y-0 right-0 grid size-11 place-items-center rounded-full"
                    aria-label={visible ? t("Şifrəni gizlət","Hide password") : t("Şifrəni göstər","Show password")}
                    onClick={() => setVisible(!visible)}>
                    {visible ? <EyeOff size={18} aria-hidden/> : <Eye size={18} aria-hidden/>}
                  </button>
                </div>
              </div>}
              <Button type="submit" disabled={busy}>
                {magic&&!registration?t("Giriş keçidini göndər","Send sign-in link"):registration
                  ? t("Qeydiyyatdan keç", "Register")
                  : t("Daxil ol", "Sign in")}
              </Button>

            </form>
            {!registration && <>
              <button className="min-h-11 text-sm font-medium text-primary" disabled={busy} onClick={()=>{setMagic(!magic);setMessage("");setVisible(false)}}>
                {magic?t("Şifrə ilə daxil ol","Sign in with password"):t("E-poçt keçidi ilə daxil ol","Sign in with email link")}
              </button>
              <Passkey/>
            </>}
          </Panel>
          </div>
          <aside>
            <Panel title={t("Kabinetdə nələr var?","Inside your account")}>
              <div className="cm-index">
                <div>
                  <h3>{t("Görüşlərim","Appointments")}</h3>
                  <p>{t("Müraciətin cavabını görün, görüşü təqvimə əlavə edin və ya yeni vaxt təklif edin.","Check requests, add appointments to your calendar or suggest a different time.")}</p>
                </div>
                <div>
                  <h3>{t("Nəticələrim","Results")}</h3>
                  <p>{t("Çinarənin sizinlə paylaşdığı nəticələri və izahları oxuyun.","Read results and explanations shared by Çinarə.")}</p>
                </div>
              </div>
              <Link className="cm-text-link" href="/ilk-gorus">{t("İlk görüşə hazırlıq","Preparing for your first meeting")} ↗</Link>
            </Panel>
          </aside>
        </div>
      )}
      {user && notice}
    </Screen>
  );
}
