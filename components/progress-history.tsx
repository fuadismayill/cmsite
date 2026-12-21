"use client"
import {useLang} from "@/lib/psystat/i18n"
export type Entry={due_at?:string;completed_at?:string;id:string;kind:string;title:string;score:number|null;body:string;created_at:string;visible:boolean}
export function Progress({items}:{items:Entry[]}){
 const {t,lang}=useLang()
 const scores=items.filter(i=>i.kind==="score" && i.score!==null)
 const titles=[...new Set(scores.map(s=>s.title))]
 return <div className="grid gap-3 sm:grid-cols-2">{titles.map(title=>{
  const series=scores.filter(s=>s.title===title).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at))
  const values=series.map(s=>Number(s.score))
  const min=Math.min(...values),max=Math.max(...values)
  const points=values.map((v,i)=>[values.length===1?150:10+280*i/(values.length-1),min===max?40:70-60*(v-min)/(max-min)])
  return <article className="rounded-2xl border bg-card p-4" key={title}><h4 className="font-semibold">{title}</h4>
   <p className="text-sm">{t("Son bal","Latest score")} <b>{values.at(-1)}</b> {values.length>1 && " · Δ "+Number((values.at(-1)!-values.at(-2)!).toFixed(3))}</p>
   <svg viewBox="0 0 300 80" className="w-full text-primary" role="img" aria-label={values.join(", ")}>
    <polyline points={points.map(p=>p.join(",")).join(" ")} stroke="currentColor" strokeWidth="2" fill="none"/>
    {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" fill="currentColor"><title>{values[i]}</title></circle>)}
   </svg>
   <details><summary className="cursor-pointer text-sm">{t("Ölçmələr","Measurements")} · {values.length}</summary>
    {series.map(s=><p key={s.id} className="text-sm">{new Date(s.created_at).toLocaleDateString(lang)} · {s.score}</p>)}</details>
  </article>
 })}</div>
}
