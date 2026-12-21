"use client"
import {useEffect,useRef,useState} from "react"
import Link from "next/link"
import {Bookmark,Check,Minus,Plus} from "lucide-react"
import {database} from "@/lib/portal"
import {useLang} from "@/lib/psystat/i18n"

export function Reading({id,body}:{id:string;body:string}) {
  const {t}=useLang()
  const text=useRef<HTMLParagraphElement>(null)
  const [size,setSize]=useState(18)
  const [progress,setProgress]=useState(0)
  const [owner,setOwner]=useState<string|null>(null)
  const [saved,setSaved]=useState<boolean|null>(null)
  const [busy,setBusy]=useState(false)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const value=Number(localStorage.getItem("cm-reading"))
    if(value>=16 && value<=26)setSize(value)
    const {data}=database().auth.onAuthStateChange((_,session)=>setOwner(session?.user.id??null))
    return ()=>data.subscription.unsubscribe()
  },[])
  useEffect(()=>{
    let active=true
    setSaved(null)
    setFailed(false)
    if(owner)void database().from("cm_bookmarks").select("article_id").eq("owner_id",owner).eq("article_id",id).maybeSingle().then(({data,error})=>{
      if(active){setSaved(Boolean(data));setFailed(Boolean(error))}
    })
    return ()=>{active=false}
  },[owner,id])
  useEffect(()=>{
    function update(){
      const box=text.current?.getBoundingClientRect()
      if(box)setProgress(Math.max(0,Math.min(1,(innerHeight-90-box.top)/box.height)))
    }
    update()
    window.addEventListener("scroll",update,{passive:true})
    window.addEventListener("resize",update)
    return ()=>{window.removeEventListener("scroll",update);window.removeEventListener("resize",update)}
  },[size,body])
  function resize(delta:number){
    setSize(size+delta)
    localStorage.setItem("cm-reading",String(size+delta))
  }
  async function toggle(){
    if(!owner || busy)return
    setBusy(true)
    const table=database().from("cm_bookmarks")
    try {
      const result=saved ? await table.delete().eq("article_id",id).eq("owner_id",owner) : await table.insert({article_id:id})
      if(result.error && result.error.code!=="23505")throw result.error
      setFailed(false)
      setSaved(!saved)
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }
  return <>
    <div className="sticky top-[calc(5rem+env(safe-area-inset-top))] z-10 flex flex-wrap items-center gap-2 rounded-2xl border bg-card/95 px-3 py-1 text-sm backdrop-blur">
      <button className="grid size-11 place-items-center" disabled={size<=16} aria-label={t("Şrifti kiçilt","Smaller text")} onClick={()=>resize(-2)}><Minus size={16}/></button>
      <span>{size}px</span>
      <button className="grid size-11 place-items-center" disabled={size>=26} aria-label={t("Şrifti böyüt","Larger text")} onClick={()=>resize(2)}><Plus size={16}/></button>
      {owner ? <button className="ml-auto inline-flex min-h-11 items-center gap-2" disabled={busy||saved===null} aria-pressed={!!saved} onClick={toggle}>
        {saved?<Check size={16}/>:<Bookmark size={16}/>}{saved?t("Saxlanıldı","Saved"):t("Saxla","Save")}
      </button> : <Link href={"/kabinet?article="+encodeURIComponent(id)} className="ml-auto py-2">{t("Saxlamaq üçün daxil ol","Sign in to save")}</Link>}
      <progress className="h-1 w-full accent-primary" aria-label={t("Oxuma gedişi","Reading progress")} max="1" value={progress}/>
    </div>
    {failed && <span role="alert">{t("Seçilmişləri yeniləmək alınmadı.","Unable to update bookmarks.")}</span>}
    <p ref={text} style={{fontSize:size}}>{body}</p>
  </>
}

export function Bookmarks({uid}:{uid:string}) {
  const {t}=useLang()
  const [items,setItems]=useState<{article_id:string;portal_articles:{title:string;title_en:string}}[]>([])
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let active=true
    void database().from("cm_bookmarks").select("article_id,portal_articles!inner(title,title_en)").eq("owner_id",uid)
      .order("saved_at",{ascending:false}).then(({data,error})=>{
        if(active){setFailed(!!error);setItems((data??[]) as unknown as typeof items)}
      })
    return ()=>{active=false}
  },[uid])
  return <details className="rounded-2xl border bg-card p-4">
    <summary className="cursor-pointer font-medium">{t("Seçilmiş məqalələr","Saved articles")} · {items.length}</summary>
    {failed ? <span role="alert">{t("Yüklənmədi","Could not load")}</span> :
      items.length ? items.map(({article_id,portal_articles:p})=><Link key={article_id} className="mt-3 block border-t py-3" href={"/meqaleler/"+article_id}>{t(p.title,p.title_en||p.title)}</Link>)
      : <Link className="block py-3 underline" href="/meqaleler">{t("Məqalələrə bax","Browse articles")}</Link>}
  </details>
}
