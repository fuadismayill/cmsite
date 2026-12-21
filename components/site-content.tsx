"use client"
import {Reading} from "./reading"
import {useState} from "react"
import Link from "next/link"
import {ArrowUpRight, ArrowRight, Plus, Search} from "lucide-react"
import {useLang} from "@/lib/psystat/i18n"
import type {Entry,Article} from "@/lib/public-content"
import {buttonVariants} from "./ui/button"

type Content={items:Entry[];failed:boolean}
function useCopy(){
  const {t,lang}=useLang()
  return {
    t,lang,
    title:(i:Entry|Article)=>t(i.title,i.title_en||i.title),
    body:(i:Entry|Article)=>t(i.body,i.body_en||i.body),
    category:(i:Article)=>t(i.category,i.category_en||i.category)
  }
}

export function Unavailable(){
  const {t}=useLang()
  return <div role="alert" className="mx-auto max-w-3xl py-10">
    <p>{t("Məzmun yüklənmədi.","Content could not be loaded.")}</p>
    <button className="mt-3 underline" onClick={()=>location.reload()}>{t("Yenidən cəhd et","Retry")}</button>
  </div>
}

function Book(){
  const {t}=useLang()
  return <Link href="/gorus" className={buttonVariants({size:"lg",className:"min-h-12 rounded-full px-6"})}>{t("Görüş al","Book a meeting")} <ArrowUpRight/></Link>
}

function More({to,children}:{to:string;children:React.ReactNode}){
  return <Link href={to} className="inline-flex w-fit items-center gap-2 border-b border-current/40 py-1 text-sm font-medium transition-colors hover:text-primary">{children}<ArrowRight size={16}/></Link>
}

function Artwork(){
  return <div aria-hidden="true" className="cm-art">
    <div className="cm-petal"/>
    <div className="cm-petal"/>
    <div className="cm-petal"/>
    <div className="cm-contours">{Array.from({length:24},(_,i)=>
      <span key={i} style={{transform:"rotate("+i*4+"deg) translateX("+i*.75+"%)"}}/>)}
    </div>
  </div>
}

function Questions({items}:{items:Entry[]}){
  const {title,body}=useCopy()
  return <div className="divide-y border-y">
    {items.map(i=><details className="group" key={i.id}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-medium">
        {title(i)} <Plus className="size-5 shrink-0 transition-transform group-open:rotate-45"/>
      </summary>
      <p className="portal-enter max-w-prose whitespace-pre-line pb-6 leading-7">{body(i)}</p>
    </details>)}
  </div>
}

function Fee({item}:{item:Entry}){
  const {lang}=useLang()
  if(item.price==null)return null
  return <span className="whitespace-nowrap text-base font-medium">{Number(item.price).toLocaleString(lang)} ₼</span>
}

function Services({items}:{items:Entry[]}){
  const {title,body}=useCopy()
  return <div className="grid grid-cols-1 gap-4 md:grid-cols-5">{items.map((i,index)=>
    <Link key={i.id} className={"cm-service-tile group grid min-w-0 grid-cols-[1fr_auto] items-end gap-4 rounded-3xl border p-6 motion-safe:transition-transform motion-safe:hover:-translate-y-1 [&>div]:col-span-2 " + (index===items.length-1 && index%2===0 ? "md:col-span-5" : index%4===0||index%4===3 ? "md:col-span-3":"md:col-span-2")} href={"/xidmetler/"+i.id}>
      <div>
        <h3 className="cm-serif text-3xl">{title(i)}</h3>
        <p className="mt-3 line-clamp-3 max-w-prose text-sm leading-6 text-muted-foreground">{body(i)}</p>
      </div>
      <Fee item={i}/>
      <ArrowUpRight className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"/>
    </Link>)}</div>
}

function Band({heading,children}:{heading:string;children:React.ReactNode}){
  return <section className="cm-band">
    <h2 className="cm-serif text-4xl sm:text-5xl">{heading}</h2>
    <div className="grid min-w-0 gap-6">{children}</div>
  </section>
}

export function Home({items,failed,posts}:{posts:Article[]}&Content){
  const {t,title,body}=useCopy()
  const intro=items.find(i=>i.kind==="intro")
  const services=items.filter(i=>i.kind==="service")
  const faq=items.filter(i=>i.kind==="faq")
  return <div className="cm-journal">
    <section className="cm-welcome">
      <div className="relative z-10">
        <p className="cm-kicker">{t("Psixoloq","Psychologist")}</p>
        <h1 className="cm-serif">{intro?title(intro):"Çinarə Məmmədova"}</h1>
        {intro&&<p className="mt-6 max-w-md whitespace-pre-line text-base leading-7 sm:text-lg sm:leading-8">{body(intro)}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <Book/><More to="/haqqimda">{t("Haqqımda","About me")}</More>
        </div>
      </div>
      <Artwork/>
    </section>
    {failed&&<Unavailable/>}
    <section id="haqqinda" className="cm-links">
      {[
        ["/yanasmam",t("Yanaşmam","My approach")],
        ["/ilk-gorus",t("İlk görüş","First appointment")],
        ["/onlayn-gorus",t("Onlayn görüş","Online appointment")]
      ].map(([url,label])=><Link key={url} href={url}>{label}<ArrowUpRight size={19}/></Link>)}
    </section>
    {services.length>0&&<Band heading={t("Xidmətlər","Services")}><Services items={services}/></Band>}
    {posts.length>0&&<Band heading={t("Bloq","Blog")}><PostList items={posts}/><More to="/meqaleler">{t("Bütün yazılar","All posts")}</More></Band>}
    {faq.length>0&&<Band heading={t("Tez-tez verilən suallar","Frequently asked questions")}>
      <Questions items={faq.slice(0,4)}/>
      <div className="flex flex-wrap gap-5"><More to="/suallar">{t("Bütün suallar","All questions")}</More><More to="/qaydalar">{t("Görüş qaydaları","Policies")}</More></div>
    </Band>}
  </div>
}

export function PageTitle({children,description}:{children:React.ReactNode;description?:string}){
  return <header className="cm-heading"><h1 className="cm-serif">{children}</h1>{description&&<p className="mt-5 max-w-xl leading-7 text-muted-foreground">{description}</p>}</header>
}

function NextSteps(){
  const {t}=useLang()
  return <div className="mt-14 flex flex-wrap items-center gap-5 border-t pt-8">
    <Book/><More to="/kabinet">{t("Şəxsi kabinet","My account")}</More>
  </div>
}

export function Section({slug,items,failed}:Content&{slug:string}){
  const {t,title,body}=useCopy()
  const pages:Record<string,[string,string[]]>={
    haqqimda:[t("Haqqımda","About me"),["about","education","experience","certificate"]],
    yanasmam:[t("Yanaşmam","My approach"),["approach"]],
    xidmetler:[t("Xidmətlər","Services"),["service"]],
    "ilk-gorus":[t("İlk görüş","First meeting"),["first"]],
    "onlayn-gorus":[t("Onlayn görüş","Online meeting"),["online"]],
    suallar:[t("Tez-tez verilən suallar","Frequently asked questions"),["faq"]],
    qaydalar:[t("Görüş qaydaları","Appointment policies"),["policy"]]
  }
  const labels:Record<string,string>={
    education:t("Təhsil","Education"),experience:t("Təcrübə","Experience"),certificate:t("Sertifikatlar","Certificates")
  }
  const [name,kinds]=pages[slug]
  if(failed)return <Unavailable/>
  return <article className="cm-journal">
    <PageTitle>{name}</PageTitle>
    {kinds.map(kind=>{
      const group=items.filter(i=>i.kind===kind)
      if(!group.length)return null
      if(kind==="faq")return <Questions key={kind} items={group}/>
      if(kind==="service")return <Services key={kind} items={group}/>
      return <section key={kind} className="cm-reading">
        {labels[kind]&&<h2 className="cm-kicker">{labels[kind]}</h2>}
        {group.map(i=><div key={i.id}>
          <h2 className="cm-serif text-3xl sm:text-4xl">{title(i)}</h2>
          <p>{body(i)}</p>
        </div>)}
      </section>
    })}
    {!items.some(i=>kinds.includes(i.kind))&&<p>{t("Bu bölmədə hələ məlumat yoxdur.","No information published yet.")}</p>}
    <div className="mt-10 flex flex-wrap gap-6">
      {slug!=="ilk-gorus"&&<More to="/ilk-gorus">{t("İlk görüş necə keçir?","What happens at the first meeting?")}</More>}
      {slug!=="xidmetler"&&<More to="/xidmetler">{t("Xidmətlər","Services")}</More>}
      {slug!=="qaydalar"&&<More to="/qaydalar">{t("Görüş qaydaları","Appointment policies")}</More>}
    </div>
    <NextSteps/>
  </article>
}

export function Service({item,items}:{item:Entry;items:Entry[]}){
  const {t,title,body}=useCopy()
  const others=items.filter(i=>i.kind==="service"&&i.id!==item.id)
  return <article className="cm-journal">
    <More to="/xidmetler">{t("Bütün xidmətlər","All services")}</More>
    <PageTitle>{title(item)}</PageTitle>
    <div className="cm-reading"><Fee item={item}/><p>{body(item)}</p></div>
    <div className="mt-8 flex flex-wrap gap-5">
      <More to="/ilk-gorus">{t("İlk görüş","First appointment")}</More>
      <More to="/onlayn-gorus">{t("Onlayn görüşə hazırlıq","Preparing to meet online")}</More>
    </div>
    <NextSteps/>
    {others.length>0&&<Band heading={t("Digər xidmətlər","Other services")}><Services items={others}/></Band>}
  </article>
}

function PostInfo({item}:{item:Article}){
  const {t,category,body}=useCopy()
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",day:"numeric",month:"numeric",year:"numeric"}).formatToParts(new Date(item.published_at))
  const date=Object.fromEntries(parts.map(p=>[p.type,p.value]))
  const months=t("yanvar fevral mart aprel may iyun iyul avqust sentyabr oktyabr noyabr dekabr","January February March April May June July August September October November December").split(" ")
  const minutes=Math.max(1,Math.ceil(body(item).trim().split(/\s+/).length/200))
  return <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground">
    <span>{category(item)}</span><span aria-hidden="true">·</span>
    <time dateTime={item.published_at}>{Number(date.day)} {months[Number(date.month)-1]} {date.year}</time>
    <span>{minutes} {t("dəq. oxu","min read")}</span>
  </div>
}

function PostList({items}:{items:Article[]}){
  const {title,body}=useCopy()
  return <div className="divide-y border-y">{items.map(i=>
    <Link className="group grid gap-3 py-7" key={i.id} href={"/meqaleler/"+i.id}>
      <PostInfo item={i}/>
      <h2 className="cm-serif flex items-center justify-between gap-4 text-3xl sm:text-4xl">{title(i)}<ArrowUpRight className="shrink-0 transition-transform group-hover:translate-x-1"/></h2>
      <p className="line-clamp-2 max-w-prose leading-7">{body(i)}</p>
    </Link>)}</div>
}

export function Blog({items,failed}:{items:Article[];failed:boolean}){
  const {t,lang,title,body,category}=useCopy()
  const [filter,setFilter]=useState("")
  const [query,setQuery]=useState("")
  const categories=[...new Map(items.map(i=>[i.category,category(i)])).entries()]
  const visible=items.filter(i=>(!filter||i.category===filter)&&
    [title(i),body(i),category(i)].join(" ").toLocaleLowerCase(lang).includes(query.trim().toLocaleLowerCase(lang)))
  if(failed)return <Unavailable/>
  return <div className="cm-journal">
    <PageTitle>{t("Bloq","Blog")}</PageTitle>
    {items.length?<div className="grid gap-6">
      <label className="flex items-center gap-3 border-b pb-3"><Search size={18}/>
        <input type="search" className="w-full bg-transparent py-1" aria-label={t("Axtarış","Search")} placeholder={t("Məqalə axtar","Search articles")} value={query} onChange={e=>setQuery(e.target.value)}/>
      </label>
      <div className="flex flex-wrap gap-2">{[["",t("Hamısı","All")],...categories].map(([key,name])=>
        <button key={key} className="rounded-full border px-4 py-2 text-sm aria-pressed:bg-foreground aria-pressed:text-background" aria-pressed={key===filter} onClick={()=>setFilter(key)}>{name}</button>)}</div>
      {visible.length?<PostList items={visible}/>:<p role="status">{t("Uyğun yazı tapılmadı.","No matches found.")}</p>}
    </div>:<div className="grid gap-5">
      <p>{t("İlk məqalə burada yayımlanacaq. Görüşə hazırlaşırsınızsa, bu bələdçilərə baxa bilərsiniz.","While the first article is being prepared, explore these appointment guides.")}</p>
      <More to="/ilk-gorus">{t("İlk görüşdə nə danışacağıq?","What will we discuss?")}</More>
      <More to="/onlayn-gorus">{t("Onlayn görüşə hazırlıq","Preparing for online meetings")}</More>
    </div>}
  </div>
}

export function Post({item,items}:{item:Article;items:Article[]}){
  const {t,title,body}=useCopy()
  const related=items.filter(i=>i.id!==item.id&&i.category===item.category).slice(0,3)
  return <article className="cm-journal">
    <More to="/meqaleler">{t("Bütün yazılar","All posts")}</More>
    <PageTitle>{title(item)}</PageTitle>
    <div className="cm-reading"><PostInfo item={item}/><Reading key={item.id} id={item.id} body={body(item)}/></div>
    {related.length>0&&<Band heading={t("Əlaqəli yazılar","Related reading")}><PostList items={related}/></Band>}
    <NextSteps/>
  </article>
}
