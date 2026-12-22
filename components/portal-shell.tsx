"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  House, Layers, ChevronDown, ArrowUpRight,
  CalendarRange,
  BookOpenText,
  CircleUserRound,
  Menu, Globe2, ArrowUp, Search,
} from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/psystat/i18n";
import { ThemeToggle } from "./psystat/theme-toggle";
import { NewYearToggle } from "./psystat/newyear-toggle";
import { NewYearHat } from "./psystat/newyear-decor";
import { LanguageToggle } from "./psystat/language-toggle";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { ReleaseNotes } from "./release-notes";
import { buttonVariants } from "@/components/ui/button";
import type {Entry} from "@/lib/public-content";
import { database } from "@/lib/portal";
export const routes = [
  { href: "/", az: "Ana səhifə", en: "Home", short: "Ana", icon: House },
  { href:"/xidmetler",az:"Xidmətlər",en:"Services",short:"Xidmətlər",icon:Layers },
  {
    href: "/gorus",
    az: "Görüş",
    en: "Book",
    short: "Görüş",
    icon: CalendarRange,
  },
  {
    href: "/meqaleler",
    az: "Məqalələr",
    en: "Blog",
    short: "Bloq",
    icon: BookOpenText,
  },
  {
    href: "/kabinet",
    az: "Şəxsi kabinet",
    en: "Account",
    short: "Kabinet",
    icon: CircleUserRound,
  },
];
function Brand() {
  return (
    <Link
      href="/"
      aria-label="Çinarə Məmmədova"
      className="relative inline-flex items-baseline whitespace-nowrap text-[26px] leading-none tracking-tight"
      style={{ fontFamily: "Montserrat Variable, sans-serif" }}
    >
      <b className="font-extrabold text-[#1f3556] dark:text-[#e2d7ff]">CM</b>
      <NewYearHat />
    </Link>
  );
}
export function PortalShell({ children,links,channels }: { children: React.ReactNode;links:Entry[];channels:{channel:string;announcement:string;maintenance:boolean}[] }) {
  const { t, lang } = useLang(),
    path = usePathname(),
    router = useRouter();
  useEffect(()=>{
    if("serviceWorker" in navigator)void navigator.serviceWorker.register("/sw.js").catch(()=>{})
  },[])
  const [searchOpen,setSearchOpen]=useState(false)
  const [query,setQuery]=useState("")
  useEffect(()=>{
    if(path==="/respond")return
    function shortcut(event:KeyboardEvent){
      if(!event.isComposing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase()==="k"){
        event.preventDefault()
        setMore(false)
        setSearchOpen(open=>!open)
      }
    }
    window.addEventListener("keydown",shortcut)
    return ()=>window.removeEventListener("keydown",shortcut)
  },[path])
  const [compact,setCompact] = useState(false)
  useEffect(()=>{
    const scroll = () => setCompact(window.scrollY > 80)
    scroll()
    window.addEventListener("scroll",scroll,{passive:true})
    return ()=>window.removeEventListener("scroll",scroll)
  },[])
  const [signedIn, setSignedIn] = useState(false),
    [more, setMore] = useState(false);
  useEffect(() => {
    const { data } = database().auth.onAuthStateChange((_, session) => setSignedIn(Boolean(session)));
    const hash = location.hash,
      invite = hash.match(/^#invite=([a-f0-9-]{36})$/i);
    if (invite) {
      sessionStorage.setItem("patientInvitation", invite[1]);
      router.replace("/kabinet");
    } else if (["#gorus", "#blog", "#kabinet"].includes(hash))
      router.replace(hash === "#blog" ? "/meqaleler" : "/" + hash.slice(1));
    return () => data.subscription.unsubscribe();
  }, [router]);
  useEffect(() => {
    setMore(false);
    setSearchOpen(false);
    setQuery("");
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        document.documentElement.classList.contains("dark")
          ? "#1c161a"
          : "#fbf1f3",
      );
  }, [path]);
  const current = routes.find(r=>r.href===path||path.startsWith(r.href+"/"))
  const services=links.filter(i=>i.kind==="service")
  const contacts=links.filter(i=>i.kind!=="service")
  const main=[
    ["/haqqimda",t("Haqqımda","About")],
    ["/yanasmam",t("Yanaşmam","Approach")],
    ["/xidmetler",t("Xidmətlər","Services")],
    ["/meqaleler",t("Bloq","Blog")]
  ]
  const guide=[
    ["/ilk-gorus",t("İlk görüş","First meeting")],
    ["/onlayn-gorus",t("Onlayn görüş","Online meeting")],
    ["/suallar",t("Tez-tez verilən suallar","FAQ")],
    ["/qaydalar",t("Görüş qaydaları","Policies")]
  ]
  const destinations = [...new Map([
    ...routes.map(r=>[r.href,t(r.az,r.en)]), ...main, ...guide,
    ...services.map(i=>["/xidmetler/"+i.id,t(i.title,i.title_en||i.title)])
  ].map(([href,label])=>[href,label] as const)).entries()]
  const matches=destinations.filter(([,label])=>label.toLocaleLowerCase(lang).includes(query.trim().toLocaleLowerCase(lang)))
  const accountLabel = signedIn ? t("Kabinetim", "My account") : t("Daxil ol", "Sign in")
  const navigation=([href,label]:string[])=><Link key={href} onClick={()=>setMore(false)} aria-current={path===href||path.startsWith(href+"/")?"page":undefined} className="inline-flex min-h-10 items-center rounded-lg transition-colors hover:text-primary aria-[current=page]:text-primary" href={href}>{label}</Link>
  const settings = (
    <div className="cm-settings">
      <div className="flex items-center justify-between">
        {t("Dil", "Language")}
        <LanguageToggle />
      </div>
      <div className="flex items-center justify-between">
        {t("Görünüş", "Appearance")}
        <ThemeToggle />
      </div>
      <div className="flex items-center justify-between">
        {t("Yeni il rejimi", "New Year mode")}
        <NewYearToggle />
      </div>
    </div>
  );
  const channel=channels.find(c=>c.channel===(path==="/respond"?"forms":"portal"))
  const announcement=channel?.announcement && <div role="status" className="mx-auto mb-4 max-w-[69rem] rounded-2xl border bg-card px-5 py-4 text-sm [overflow-wrap:anywhere]">{channel.announcement}</div>
  if(channel?.maintenance)return <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-5 px-6">
    <Brand/><h1 className="cm-serif text-4xl">{t("Texniki işlər aparılır","Under maintenance")}</h1>
    {announcement||<p>{t("Bir az sonra yenidən yoxlayın.","Please check back shortly.")}</p>}
  </main>
  if (path === "/respond") return <>{announcement}{children}</>
  return (
    <div id="top" tabIndex={-1} className="min-h-dvh outline-none bg-background text-foreground">
      <div className="flex min-h-dvh flex-col">
        <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-card focus:p-4">
          {t("Məzmuna keç","Skip to content")}
        </a>
        <header className={cn(compact && "cm-scrolled","workspace-topbar sticky z-30 px-3 pt-3 sm:px-6")}>
          <div className="cm-masthead">
            <Brand/>
            <nav aria-label={t("Əsas menyu","Main menu")} className="hidden items-center gap-6 text-sm font-medium lg:flex">
              {main.slice(0,2).map(navigation)}
              <Popover.Root>
                <Popover.Trigger className="inline-flex min-h-11 items-center gap-1 rounded-lg hover:text-primary aria-expanded:text-primary">
                  {main[2][1]} <ChevronDown size={14} aria-hidden/>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Positioner side="bottom" align="start" sideOffset={14} className="z-50">
                    <Popover.Popup className="cm-popover cm-services-menu" aria-label={main[2][1]}>
                      {[main[2], ...services.map(i=>["/xidmetler/"+i.id,t(i.title,i.title_en||i.title)]), ...guide.slice(0,2)].map(([href,label])=>
                        <Popover.Close key={href} render={<Link href={href}/>} nativeButton={false}>
                          {label}<ArrowUpRight size={15} aria-hidden/>
                        </Popover.Close>
                      )}
                    </Popover.Popup>
                  </Popover.Positioner>
                </Popover.Portal>
              </Popover.Root>
              {navigation(main[3])}
              {navigation(guide[2])}
            </nav>
            <div className="flex items-center gap-1 sm:gap-2">
              <Dialog open={searchOpen} onOpenChange={open=>{setSearchOpen(open);if(!open)setQuery("")}}>
                <DialogTrigger className="grid size-10 place-items-center rounded-full hover:bg-muted" aria-label={t("Səhifə və xidmət axtar","Find a page or service")} aria-keyshortcuts="Control+k Meta+k"><Search size={18}/></DialogTrigger>
                <DialogContent className="grid max-h-[80dvh] min-w-0 grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden sm:max-w-lg">
                  <DialogTitle>{t("Səhifələr və xidmətlər","Pages and services")}</DialogTitle>
                  <input autoFocus type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label={t("Axtarış","Search")} placeholder={t("Səhifə və ya xidmət adı","Page or service name")} className="min-h-11 rounded-xl border bg-background px-3 text-base"/>
                  <div className="grid overflow-y-auto">
                    {matches.map(([href,label])=><Link key={href} href={href} onClick={()=>{setSearchOpen(false);setQuery("")}} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 hover:bg-muted focus-visible:bg-muted">{label}<ArrowUpRight size={16} aria-hidden/></Link>)}
                    {!matches.length && <p role="status" className="p-3">{t("Nəticə tapılmadı.","No results found.")}</p>}
                  </div>
                </DialogContent>
              </Dialog>
              <Popover.Root>
                <Popover.Trigger aria-label={t("Dil və görünüş","Language and appearance")} className="cm-display-trigger">
                  <Globe2 size={17} aria-hidden/>{lang.toUpperCase()}
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Positioner side="bottom" align="end" sideOffset={12} className="z-50">
                    <Popover.Popup className="cm-popover">
                      <Popover.Title className="cm-serif text-2xl">{t("Dil və görünüş","Language and appearance")}</Popover.Title>
                      {settings}
                    </Popover.Popup>
                  </Popover.Positioner>
                </Popover.Portal>
              </Popover.Root>
              <Link className="cm-account-link" aria-current={path==="/kabinet"?"page":undefined} href="/kabinet">
                <CircleUserRound size={18} aria-hidden/>{accountLabel}
              </Link>
              <Link className={buttonVariants({className:"hidden! min-h-11 px-5! lg:inline-flex!"})} href="/gorus">
                {t("Görüş al","Book a meeting")} <ArrowUpRight aria-hidden/>
              </Link>
              <Dialog open={more} onOpenChange={setMore}>
                <DialogTrigger aria-label={t("Menyu","Menu")} className="grid size-11 place-items-center rounded-full bg-muted lg:hidden"><Menu size={20}/></DialogTrigger>
                <DialogContent className="workspace-more-sheet max-h-[85dvh] overflow-y-auto" onTouchStart={e=>{e.currentTarget.dataset.start=e.currentTarget.scrollTop<=0?String(e.touches[0].clientY):""}} onTouchEnd={e=>{const y=e.currentTarget.dataset.start;if(y && e.changedTouches[0].clientY-Number(y)>90)setMore(false)}}>
                  <DialogTitle className="cm-serif text-3xl">{t("Menyu","Menu")}</DialogTitle>
                  <nav aria-label={t("Əsas menyu","Main menu")} className="cm-menu-links">
                    {[...main,...guide].map(navigation)}
                  </nav>
                  <Link className={buttonVariants({className:"min-h-11"})} href="/gorus" onClick={()=>setMore(false)}>
                    {t("Görüş al","Book a meeting")} <ArrowUpRight aria-hidden/>
                  </Link>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>
        <main id="content" tabIndex={-1} className="mx-auto scroll-mt-24 outline-none w-full min-w-0 max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
          {announcement}
          <div className="cm-page" key={path}>{children}</div>
        </main>
        <footer className="cm-colophon">
          <div className="mx-auto max-w-[69rem]">
            <div className="flex flex-wrap items-center justify-between gap-5 border-b pb-7">
              <div>
                <p className="cm-kicker">{t("Psixoloq","Psychologist")}</p>
                <p className="cm-serif mt-2 text-[clamp(1.85rem,5vw,4rem)]">Çinarə Məmmədova</p>
              </div>
              <Link className={buttonVariants({className:"min-h-12 px-6!"})} href="/gorus">
                {t("Görüş üçün vaxt seç","Choose a time")} <ArrowUpRight aria-hidden/>
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-7 py-8 md:grid-cols-[1fr_1fr_1.25fr]">
              <nav aria-label={t("Tanışlıq","Explore")}>
                <h2>{t("Tanışlıq","Explore")}</h2>
                {main.map(navigation)}
              </nav>
              <nav aria-label={t("Görüş haqqında","Appointments")}>
                <h2>{t("Görüş haqqında","Appointments")}</h2>
                {guide.map(navigation)}
              </nav>
              <div className="col-span-2 min-w-0 md:col-span-1">
                <h2>{t("Əlaqə və kabinet","Contact and account")}</h2>
                {navigation(["/kabinet",signedIn?accountLabel:t("Şəxsi kabinet","Account")])}
                {contacts.map(i=><div key={i.id} className="mt-3 [overflow-wrap:anywhere]">
                  <p className="text-xs text-muted-foreground">{t(i.title,i.title_en||i.title)}</p>
                  {i.link?.startsWith("https://") ? <a target="_blank" rel="noreferrer" className="inline-block py-2 hover:underline" href={i.link}>{t(i.body,i.body_en||i.body)} ↗</a> : t(i.body,i.body_en||i.body)}
                </div>)}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t pt-5 text-xs text-muted-foreground">
              <span>© {new Date().getFullYear()} CM <span className="ml-2 border-l pl-3 tabular-nums"><ReleaseNotes/></span></span>
              <a href="#top" className="inline-flex min-h-11 items-center gap-2 font-medium hover:text-foreground">
                {t("Yuxarı","Back to top")}<ArrowUp size={16} aria-hidden/>
              </a>
            </div>
          </div>
        </footer>
      </div>
      <nav aria-label={t("Mobil menyu","Mobile navigation")} className="winter-dock workspace-mobile-nav fixed z-30 mx-auto max-w-md rounded-[1.75rem] border border-border/70 bg-card/95 p-1 shadow-lg backdrop-blur-md lg:hidden">
        <div className="relative isolate grid grid-cols-5">
          {current&&<span aria-hidden="true" className="absolute inset-y-0 left-0 -z-10 w-1/5 rounded-3xl cm-prism-dock-slider transition-transform motion-reduce:transition-none" style={{transform:"translateX("+100*routes.indexOf(current)+"%)"}}/>}
          {routes.map(({href,short,en,icon:Icon})=>
            <Link key={href} href={href} aria-current={href===current?.href?"page":undefined}
              className={cn("cm-prism-nav flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium",href===current?.href?"text-primary":"text-muted-foreground")}>
              <span data-ui-nav-icon="" aria-hidden="true"><Icon/></span>
              {t(short,en)}
            </Link>)}
        </div>
      </nav>
    </div>
  )
}
