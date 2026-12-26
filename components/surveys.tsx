"use client"
import {useEffect,useRef,useState} from "react"
import {database} from "@/lib/portal"
import {useLang} from "@/lib/psystat/i18n"
import {Button} from "./ui/button"
import {TurnstileCaptcha} from "./turnstile-captcha"

type Question={key:string;prompt:string;kind:string;options:string[];when:string;equals:number}
type Survey={id:string;title:string;questions:Question[];anonymous:boolean;deadline:string|null}

export function Surveys({assigned=false}:{assigned?:boolean}){
  const [forms,setForms]=useState<Survey[]>([])
  const [status,setStatus]=useState("loading")
  const {t}=useLang()
  useEffect(()=>{
    let live=true
    async function load(){
      const target=assigned?null:location.hash.slice(1)
      setStatus("loading")
      if(!assigned&&!target){setStatus("empty");return}
      const {data,error}=await database().rpc("read_forms",{target})
      if(!live||(!assigned&&target!==location.hash.slice(1)))return
      setForms(data??[])
      setStatus(error?"error":"ready")
    }
    void load()
    if(!assigned)window.addEventListener("hashchange",load)
    return ()=>{live=false;window.removeEventListener("hashchange",load)}
  },[assigned])
  if(status==="loading")return <p role="status">{t("Yüklənir…","Loading…")}</p>
  if(status==="empty")return <p>{t("Sorğunu açmaq üçün sizə verilmiş tam keçiddən istifadə edin.","Open the full survey link you received.")}</p>
  if(status==="error"||(!assigned&&!forms.length))return <p role="alert">{t("Sorğu açılmadı. Keçidi və cavab müddətini yoxlayın.","Survey unavailable. Check the link and deadline.")}</p>
  return forms.map(form=><SurveyCard key={form.id} form={form}/>)
}

function SurveyCard({form}:{form:Survey}){
  const {t}=useLang()
  const [answers,setAnswers]=useState<Record<string,string|number>>({})
  const [state,setState]=useState("idle")
  const [review,setReview]=useState(false)
  const [captchaToken,setCaptchaToken]=useState("")
  const [captchaReset,setCaptchaReset]=useState(0)
  const [errorMessage,setErrorMessage]=useState("")
  const reviewTitle=useRef<HTMLHeadingElement>(null)
  const editTarget=useRef("")
  useEffect(()=>{
    if(review)reviewTitle.current?.focus()
    else if(editTarget.current){
      document.getElementById(editTarget.current)?.querySelector<HTMLElement>("textarea, input:checked, input")?.focus()
      editTarget.current=""
    }
  },[review])
  const [nonce]=useState(()=>crypto.randomUUID())
  const visible:Question[]=[]
  for(const q of form.questions){
    if(!q.when||visible.some(p=>p.key===q.when&&answers[p.key]===q.equals))visible.push(q)
  }
  const filled=visible.filter(q=>String(answers[q.key]??"").trim()).length
  if(state==="done")return <p role="status" className="cm-notice">✓ {form.title} · {t("Cavabınız qeydə alındı.","Response recorded.")}</p>
  return <form className="cm-survey grid min-w-0 gap-7" onSubmit={async e=>{
    e.preventDefault()
    if(state==="busy")return
    if(!review){setReview(true);return}
    if(form.anonymous&&!captchaToken){
      setState("error")
      setErrorMessage(t("Zəhmət olmasa CAPTCHA təsdiqini tamamlayın.","Please complete the CAPTCHA verification."))
      return
    }
    setState("busy")
    setErrorMessage("")
    try {
      const {data:sessionData}=await database().auth.getSession()
      const response=await fetch("/api/forms/answer",{
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          ...(sessionData.session?.access_token?{Authorization:"Bearer "+sessionData.session.access_token}:{})
        },
        body:JSON.stringify({
          formId:form.id,
          nonce,
          answers:Object.fromEntries(visible.map(q=>[q.key,answers[q.key]])),
          captchaToken:captchaToken||undefined
        })
      })
      const result=await response.json().catch(()=>({}))
      if(!response.ok)throw new Error(result.error||t("Cavabı saxlamaq mümkün olmadı.","Could not save your response."))
      setState("done")
      navigator.vibrate?.(15)
    } catch(error) {
      setState("error")
      setErrorMessage(error instanceof Error?error.message:t("Cavabı saxlamaq mümkün olmadı.","Could not save your response."))
      setCaptchaToken("")
      setCaptchaReset(value=>value+1)
    }
  }}>
    <header className="grid gap-2">
      <h2 className="cm-serif text-3xl">{form.title}</h2>
      {form.anonymous&&<p className="text-sm">{t("Anonim sorğu. Şəxsi məlumat yazmayın.","Anonymous survey. Avoid identifying details.")}</p>}
      {form.deadline&&<time>{t("Son tarix","Due")} · {new Date(form.deadline).toLocaleString()}</time>}
      <div className="cm-answer-progress">
        <div><span>{t("Cavablandırılan suallar","Questions answered")}</span><strong>{filled} / {visible.length}</strong></div>
        <progress aria-label={t("Sorğunun gedişi","Survey progress")} value={filled} max={Math.max(1,visible.length)}/>
        {!review && filled<visible.length && <button type="button" onClick={()=>{
          const next=visible.find(q=>!String(answers[q.key]??"").trim())
          if(next)document.getElementById(form.id+"-"+next.key)?.querySelector<HTMLElement>("textarea,input")?.focus()
        }}>{t("İlk cavabsız suala keç","Go to first unanswered question")}</button>}
      </div>
    </header>
    {review && <section className="grid gap-3">
      <h3 ref={reviewTitle} tabIndex={-1} className="text-xl font-semibold">{t("Cavablarınızı yoxlayın","Check your answers")}</h3>
      <dl className="divide-y rounded-2xl border bg-card px-4">{visible.map((q,i)=><div key={q.key} className="grid gap-1 py-3 sm:grid-cols-[1fr_auto]">
        <dt className="font-medium">{i+1}. {q.prompt}</dt>
        <dd className="whitespace-pre-wrap break-words text-muted-foreground sm:row-start-2">{q.kind==="text"?answers[q.key]:q.options[Number(answers[q.key])-1]}</dd>
        <dd className="sm:col-start-2 sm:row-span-2 sm:row-start-1"><button type="button" disabled={state==="busy"} className="min-h-11 text-primary underline" onClick={()=>{
          editTarget.current=form.id+"-"+q.key;setReview(false);setState("idle")
        }}>{t("Dəyiş","Change")}<span className="sr-only"> · {q.prompt}</span></button></dd>
      </div>)}</dl>
    </section>}
    {!review && visible.map((q,i)=><fieldset id={form.id+"-"+q.key} key={q.key} disabled={state==="busy"} className="grid min-w-0 gap-2">
      <legend className="cm-question-title"><span>{i+1}</span> {q.prompt}</legend>
      {q.kind==="text"?<textarea required maxLength={2000} className="cm-answer-text" aria-label={q.prompt} value={answers[q.key]??""} onChange={e=>setAnswers({...answers,[q.key]:e.target.value})}/>:
      q.options.map((option,index)=><label key={index} className="cm-answer-option">
        <input type="radio" required className="accent-primary" name={q.key} checked={answers[q.key]===index+1} onChange={()=>setAnswers({...answers,[q.key]:index+1})}/>{option}
      </label>)}
    </fieldset>)}
    {form.anonymous&&<TurnstileCaptcha
      siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||""}
      resetKey={captchaReset}
      onVerify={setCaptchaToken}
      onReset={()=>setCaptchaToken("")}
    />}
    {state==="error"&&<p role="alert">{errorMessage||t("Cavab saxlanmadı. Bağlantını və sorğunun hələ açıq olduğunu yoxlayın.","Could not save. Check your connection and the deadline.")}</p>}
    <Button type="submit" aria-busy={state==="busy"} disabled={state==="busy"||filled!==visible.length}>{state==="busy"?t("Göndərilir…","Sending…"):review?t("Təsdiqlə və göndər","Confirm and submit"):t("Cavabları yoxla","Review answers")}</Button>
  </form>
}
