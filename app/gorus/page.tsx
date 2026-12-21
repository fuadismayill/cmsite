"use client";
import {Waitlist} from "@/components/care"
import { useEffect, useState, type FormEvent } from "react";
import { database } from "@/lib/portal";
import { Screen, Panel, fieldStyle } from "@/components/portal-content";
import Link from "next/link";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/psystat/i18n";
const dayKey=(slot:string)=>new Date(slot).toLocaleDateString("en-CA",{timeZone:"Asia/Baku"})

function TimePicker({slots,selected,choose}:{slots:string[];selected:string;choose:(slot:string)=>void}){
  const {lang,t}=useLang()
  const dates=[...new Set(slots.map(dayKey))]
  const [day,setDay]=useState("")
  const active=selected?dayKey(selected):dates.includes(day)?day:dates[0]
  const times=slots.filter(slot=>dayKey(slot)===active)
  const label=(slot:string)=>new Date(slot).toLocaleDateString(lang,{timeZone:"Asia/Baku",weekday:"long",day:"numeric",month:"long"})
  return <div className="grid gap-4">
    <button type="button" className="grid gap-1 rounded-2xl border border-primary/25 bg-primary/5 p-4 text-left hover:bg-primary/10" aria-pressed={selected===slots[0]} onClick={()=>choose(slots[0])}>
      <span className="text-xs text-muted-foreground">{t("Ən yaxın boş vaxt · Bakı","Next available · Baku")}</span>
      <strong>{label(slots[0])} · {new Date(slots[0]).toLocaleTimeString(lang,{timeZone:"Asia/Baku",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}</strong>
    </button>
    {dates.length>1?<label className={fieldStyle}>
      {t("Tarix","Date")}
      <select value={active} onChange={e=>{setDay(e.target.value);choose("")}}>
        {dates.map(date=><option key={date} value={date}>{label(slots.find(slot=>dayKey(slot)===date)!)}</option>)}
      </select>
    </label>:<p className="font-medium">{label(times[0])}</p>}
    <div className="cm-times">
      {times.map(slot=><Button key={slot} type="button" aria-pressed={selected===slot} variant={selected===slot?"default":"outline"} onClick={()=>choose(slot)}>
        {new Date(slot).toLocaleTimeString(lang,{timeZone:"Asia/Baku",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}
      </Button>)}
    </div>
  </div>
}

export default function Booking() {
  const { t, lang } = useLang(),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(""),
    [sent, setSent] = useState(false);
  const [review, setReview] = useState<{contact:string; time:Date}|null>(null);
  const [signedIn,setSignedIn]=useState<string|null>(null);
  useEffect(()=>{const {data}=database().auth.onAuthStateChange((_,session)=>setSignedIn(session?.user.email??""));return ()=>data.subscription.unsubscribe()},[]);
  const [slots,setSlots]=useState<string[]|null>(null);
  const [slotError,setSlotError]=useState(false);
  const [selected,setSelected]=useState("");
  async function loadSlots(){
    setSlotError(false);
    const {data,error}=await database().rpc("portal_open_slots");
    if(error){setSlotError(true);setSlots([]);return}
    const available=(data as {starts_at:string}[]).map(row=>row.starts_at).sort((a,b)=>Date.parse(a)-Date.parse(b));
    setSlots(available);
    const saved=sessionStorage.getItem("cm-selected-slot");
    setSelected(saved && available.includes(saved)?saved:"");
  }
  useEffect(()=>{void loadSlots()},[]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setSent(false);
    const form = e.currentTarget,
      data = new FormData(form),
      time = new Date(String(data.get("time")));
    if (!(time.getTime() > Date.now())) {
      setStatus(
        t("Gələcək tarix və saat seçin.", "Choose a future date and time."),
      );
      return;
    }
    if (!review || review.contact !== String(data.get("contact")).trim() || review.time.getTime() !== time.getTime()) {
      setReview({contact:String(data.get("contact")).trim(),time});
      setStatus("");
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      const { error } = await database()
        .from("portal_bookings")
        .insert({
          contact: String(data.get("contact")).trim(),
          requested_at: time.toISOString(),
        });
      if (error?.message === "portal_booking_cooldown") {
        setStatus(t("Bir saat ərzində yalnız bir görüş sorğusu göndərə bilərsiniz. Son sorğudan bir saat sonra yenidən cəhd edin.","You can send one appointment request per hour. Try again one hour after your last request."));
        return;
      }
      if(error?.message==="portal_slot_unavailable"||error?.message==="portal_request_pending"){
        setStatus(error.message==="portal_request_pending"?t("Artıq gözləyən görüş sorğunuz var.","You already have a pending request."):t("Bu saat artıq boş deyil. Başqa vaxt seçin.","This time is no longer available. Choose another time."));
        sessionStorage.removeItem("cm-selected-slot");setSelected("");setReview(null);await loadSlots();return;
      }
      if (error) throw error;
      sessionStorage.removeItem("cm-selected-slot");
      form.reset();
      setSelected("");
      void loadSlots();
      setReview(null);
      setSent(true);
      setStatus(
        t(
          "Sorğunuz göndərildi. Cavab üçün qeyd etdiyiniz əlaqə vasitəsindən istifadə ediləcək.",
          "Request sent. You will be contacted using the details you provided.",
        ),
      );
    } catch {
      setStatus(
        t(
          "Sorğu göndərilmədi. Yenidən yoxlayın.",
          "Unable to send your request. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen
      title={t("Görüş al", "Book a meeting")}
      description={t(
        "Sizə uyğun vaxtı seçin. Görüşün təsdiqini və ya yeni vaxt təklifini şəxsi kabinetdə görəcəksiniz.",
        "Choose a time. Check your account for confirmation or a proposed new time.",
      )}
    >
      <div className="cm-columns">
        <div className="cm-focus-card">
        <Panel title={t("Vaxt seçimi", "Choose a time")}>
            <fieldset className="grid gap-3">
              <legend className="cm-kicker mb-3">{t("Boş saatlar · Bakı vaxtı","Available times · Baku time")}</legend>
              
              {slotError ? <Button type="button" variant="outline" onClick={loadSlots}>{t("Saatlar yüklənmədi · Yenilə","Unable to load times · Retry")}</Button> :
               slots===null ? <p role="status">{t("Yüklənir…","Loading…")}</p> :
               !slots.length ? <p className="py-2 leading-7">{t("Hazırda seçim üçün boş saat yoxdur.","There are no available times right now.")}</p> :
               <TimePicker slots={slots} selected={selected} choose={slot=>{
                 setSelected(slot)
                 if(slot)sessionStorage.setItem("cm-selected-slot",slot)
                 else sessionStorage.removeItem("cm-selected-slot")
                 setReview(null)
                 setStatus("")
               }}/>}
            </fieldset>
          {signedIn===null ? <p role="status">{t("Hesab yoxlanılır…","Checking your account…")}</p> : !signedIn ? (
            <div className="grid gap-4 border-t pt-5">
              <p className="text-sm text-muted-foreground">{slots?.length===0&&!slotError?t("Gözləmə siyahısına yazılmaq üçün hesabınıza daxil olun.","Sign in to join the waitlist."):t("Sorğunu göndərmək üçün hesabınıza daxil olun.","Sign in to send your request.")}</p>
              <div className="cm-book-actions">
                <Link className={buttonVariants()} href="/kabinet?next=gorus">{t("Daxil ol","Sign in")}</Link>
                <Link className={buttonVariants({variant:"outline"})} href="/kabinet?mode=register&next=gorus">{t("Hesab yarat","Create account")}</Link>
              </div>
            </div>
          ) : !!slots?.length && <form onSubmit={submit} onChange={()=>setReview(null)} className="grid gap-5 border-t pt-4">
            <input type="hidden" name="time" value={selected}/>
            <label className={fieldStyle}>
              {t("Telefon və ya e-poçt", "Phone or email")}
              <Input
                className="h-11"
                key={signedIn}
                defaultValue={signedIn}
                name="contact"
                required
                minLength={3}
                maxLength={200}
              />
            </label>
            {review && <div role="status" className="portal-enter cm-notice"><strong>{t("Göndərməzdən əvvəl yoxlayın","Review before sending")}</strong><span>{review.time.toLocaleString(lang,{timeZone:"Asia/Baku"})}</span><span className="break-all">{review.contact}</span></div>}
            <Button
              type="submit"
              className="justify-self-start"
              disabled={busy || !selected}
            >
              {busy
                ? t("Göndərilir…", "Sending…")
                : review ? t("Sorğunu göndər", "Send request") : t("Davam et", "Continue")}
            </Button>
          </form>}
            {status && <div role={sent ? "status" : "alert"} className={sent ? "cm-notice" : "cm-notice cm-error"}><p>{status}</p>{sent && <Link href="/kabinet#gorusler" className="mt-2 inline-block font-medium text-primary underline">{t("Görüşlərimə bax","View my appointments")}</Link>}</div>}
          {signedIn&&slots&&!slotError&&(slots.length?
            <details className="cm-visit-actions">
              <summary>{t("Uyğun vaxt tapmadınız?","No suitable time?")}</summary>
              <Waitlist key={signedIn} email={signedIn}/>
            </details>:<Waitlist key={signedIn} email={signedIn}/>)}
        </Panel>
        </div>
        <aside>
          <Panel title={signedIn?t("Sorğudan sonra","After your request"):t("Görüş necə ayarlanır?","How to book")}>
            {signedIn ? <>
              <p className="leading-7">{t("Görüşün vaxtını dəyişmək və ya müraciəti ləğv etmək üçün kabinetdə görüşü açın.","To reschedule or cancel, open the appointment in your account.")}</p>
              <Link className="cm-text-link" href="/kabinet#gorusler">{t("Görüşlərimə bax","View my appointments")} ↗</Link>
            </> : (
              <ol className="cm-steps">
                <li>{t("Boş saatı seçin.","Choose an available time.")}</li>
                <li>{t("Hesabınıza daxil olun və ya qeydiyyatdan keçin.","Sign in or create an account.")}</li>
                <li>{t("Əlaqə məlumatınızı yoxlayıb sorğunu göndərin.","Review your contact details and submit.")}</li>
              </ol>
            )}
            <div className="flex flex-wrap gap-x-5 gap-y-3">
              <Link className="cm-text-link" href="/ilk-gorus">{t("İlk görüş","First meeting")} ↗</Link>
              <Link className="cm-text-link" href="/qaydalar">{t("Görüş qaydaları","Policies")} ↗</Link>
            </div>
          </Panel>
        </aside>
      </div>
    </Screen>
  );
}
