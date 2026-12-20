"use client";
import {Waitlist} from "@/components/care"
import { useEffect, useState, type FormEvent } from "react";
import { database } from "@/lib/portal";
import { Screen, Panel, fieldStyle } from "@/components/portal-content";
import Link from "next/link";
import { buttonVariants, Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/psystat/i18n";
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
    const available=(data as {starts_at:string}[]).map(row=>row.starts_at);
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
      title={t("Görüş üçün müraciət", "Request an appointment")}
      description={t(
        "İstədiyiniz vaxtı bildirin. Sorğunuza baxıldıqdan sonra sizinlə əlaqə saxlanılacaq.",
        "Choose a preferred time. You will be contacted after your request is reviewed.",
      )}
    >
      <div className={"grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]"}>
        <Panel title={t("Vaxt seçimi", "Choose a time")}>
            <fieldset className="grid gap-3">
              <legend className="mb-2 font-semibold">{t("Boş saatlar · Bakı vaxtı","Available times · Baku time")}</legend>
              
              {slotError ? <Button type="button" variant="outline" onClick={loadSlots}>{t("Saatlar yüklənmədi · Yenilə","Unable to load times · Retry")}</Button> :
               slots===null ? <p role="status">{t("Yüklənir…","Loading…")}</p> :
               !slots.length ? <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{t("Hazırda seçim üçün boş saat yoxdur.","There are no available times right now.")}</p> :
               <div className="flex flex-wrap gap-2">{slots.map(slot=><Button key={slot} type="button" aria-pressed={selected===slot} variant={selected===slot?"default":"outline"} onClick={()=>{setSelected(slot);sessionStorage.setItem("cm-selected-slot",slot);setReview(null);setStatus("")}}>{new Date(slot).toLocaleString(lang,{timeZone:"Asia/Baku",weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</Button>)}</div>}
            </fieldset>
          {signedIn && <Waitlist key={signedIn} email={signedIn}/>}
          {signedIn===null ? <p role="status">{t("Hesab yoxlanılır…","Checking your account…")}</p> : !signedIn ? (
            <div className="grid gap-3 border-t pt-4">
              <p className="text-sm text-muted-foreground">{t("Sorğunu göndərmək üçün hesabınıza daxil olun.","Sign in to send your request.")}</p>
              <div className="flex flex-wrap gap-2">
                <Link className={buttonVariants()} href="/kabinet?next=gorus">{t("Daxil ol","Sign in")}</Link>
                <Link className={buttonVariants({variant:"outline"})} href="/kabinet?mode=register&next=gorus">{t("Hesab yarat","Create account")}</Link>
              </div>
            </div>
          ) : <form onSubmit={submit} onChange={()=>setReview(null)} className="grid gap-5 border-t pt-4">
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
            {review && <div role="status" className="portal-enter grid gap-1 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm"><strong>{t("Göndərməzdən əvvəl yoxlayın","Review before sending")}</strong><span>{review.time.toLocaleString(lang,{timeZone:"Asia/Baku"})}</span><span className="break-all">{review.contact}</span></div>}
            <Button
              type="submit"
              className="justify-self-start"
              disabled={busy || !selected}
            >
              {busy
                ? t("Göndərilir…", "Sending…")
                : review ? t("Sorğunu göndər", "Send request") : t("Davam et", "Continue")}
            </Button>
            {status && <div role={sent ? "status" : "alert"} className={sent ? "rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm" : "rounded-xl border border-destructive/35 bg-destructive/10 p-4 text-sm"}><p>{status}</p>{sent && <Link href="/kabinet#gorusler" className="mt-2 inline-block font-medium text-primary underline">{t("Görüşlərimə bax","View my appointments")}</Link>}</div>}
          </form>}
        </Panel>
        {signedIn && <Panel title={t("Sorğudan sonra","After you send the request")}>
          <div className="grid gap-3 text-sm leading-6 text-muted-foreground">
            <div className="rounded-xl border bg-muted/30 p-4"><p className="font-semibold text-foreground">{t("Təsdiq gözlənilir","Pending confirmation")}</p><p>{t("Psixoloq görüşü təsdiqləyə və ya başqa vaxt təklif edə bilər.","Your psychologist can confirm the appointment or propose another time.")}</p></div>
            <Link className={buttonVariants({variant:"outline"})} href="/kabinet#gorusler">{t("Görüşlərimə bax","View my appointments")}</Link>
          </div>
        </Panel>}
        {signedIn==="" && <Panel title={t("Görüş necə ayarlanır?","How does it work?")}><ol className="grid list-decimal gap-4 pl-6 text-sm marker:font-semibold marker:text-primary"><li>{t("Boş saatı seçin","Choose an available time")}</li><li>{t("Daxil olun və sorğunu göndərin","Sign in and send your request")}</li><li>{t("Cavabı kabinetinizdə izləyin","Track the response in your account")}</li></ol></Panel>}
      </div>
    </Screen>
  );
}
