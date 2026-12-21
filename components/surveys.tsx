"use client"
import {useEffect,useState} from "react"
import {database} from "@/lib/portal"
import {useLang} from "@/lib/psystat/i18n"
import {Button} from "./ui/button"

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
  const [nonce]=useState(()=>crypto.randomUUID())
  const visible:Question[]=[]
  for(const q of form.questions){
    if(!q.when||visible.some(p=>p.key===q.when&&answers[p.key]===q.equals))visible.push(q)
  }
  const filled=visible.filter(q=>String(answers[q.key]??"").trim()).length
  if(state==="done")return <p role="status" className="rounded-2xl border bg-card p-6">✓ {form.title} · {t("Cavabınız qeydə alındı.","Response recorded.")}</p>
  return <form className="grid gap-6 rounded-3xl border bg-card p-5 sm:p-8" onSubmit={async e=>{
    e.preventDefault()
    if(state==="busy")return
    setState("busy")
    const {error}=await database().rpc("answer_form",{target:form.id,nonce,answers:Object.fromEntries(visible.map(q=>[q.key,answers[q.key]]))})
    setState(error?"error":"done")
    if(!error)navigator.vibrate?.(15)
  }}>
    <header className="grid gap-2">
      <h2 className="text-xl font-semibold">{form.title}</h2>
      {form.anonymous&&<p className="text-sm">{t("Anonim sorğu. Şəxsi məlumat yazmayın.","Anonymous survey. Avoid identifying details.")}</p>}
      {form.deadline&&<time>{t("Son tarix","Due")} · {new Date(form.deadline).toLocaleString()}</time>}
      <label className="flex items-center gap-3 text-sm"><progress className="w-full accent-primary" value={filled} max={visible.length}/>{filled}/{visible.length}</label>
    </header>
    {visible.map((q,i)=><fieldset key={q.key} disabled={state==="busy"} className="grid min-w-0 gap-2">
      <legend className="mb-3 font-medium">{i+1}. {q.prompt}</legend>
      {q.kind==="text"?<textarea required maxLength={2000} className="rounded-xl border bg-background p-3" aria-label={q.prompt} value={answers[q.key]??""} onChange={e=>setAnswers({...answers,[q.key]:e.target.value})}/>:
      q.options.map((option,index)=><label key={index} className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors has-checked:border-primary has-checked:bg-primary/10">
        <input type="radio" required className="accent-primary" name={q.key} checked={answers[q.key]===index+1} onChange={()=>setAnswers({...answers,[q.key]:index+1})}/>{option}
      </label>)}
    </fieldset>)}
    {state==="error"&&<p role="alert">{t("Cavab saxlanmadı. Bağlantını və sorğunun hələ açıq olduğunu yoxlayın.","Could not save. Check your connection and the deadline.")}</p>}
    <Button type="submit" aria-busy={state==="busy"} disabled={state==="busy"||filled!==visible.length}>{state==="busy"?t("Göndərilir…","Sending…"):t("Göndər","Submit")}</Button>
  </form>
}
