"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  House, Layers, ChevronDown, ArrowUpRight,
  CalendarRange,
  BookOpenText,
  CircleUserRound,
  Menu, SlidersHorizontal,
} from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/psystat/i18n";
import { ThemeToggle } from "./psystat/theme-toggle";
import { NewYearToggle } from "./psystat/newyear-toggle";
import { NewYearHat } from "./psystat/newyear-decor";
import { LanguageToggle } from "./psystat/language-toggle";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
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
      className="relative inline-flex items-baseline whitespace-nowrap text-[22px] leading-none tracking-tight"
      style={{ fontFamily: "Montserrat Variable, sans-serif" }}
    >
      <b className="font-extrabold text-[#1f3556] dark:text-[#e2d7ff]">CM</b>
      <NewYearHat />
    </Link>
  );
}
export function PortalShell({ children,links }: { children: React.ReactNode;links:Entry[] }) {
  const { t, lang } = useLang(),
    path = usePathname(),
    router = useRouter();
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
  const navigation=([href,label]:string[])=><Link key={href} onClick={()=>setMore(false)} aria-current={path===href?"page":undefined} className="py-1.5 hover:underline aria-[current=page]:underline underline-offset-4" href={href}>{label}</Link>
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
  if (path === "/respond") return <>{children}</>
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="flex min-h-dvh flex-col">
        <header className="workspace-topbar sticky z-30 border-b border-border/60 bg-background/90 backdrop-blur-xl">
          <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Brand/>
            <nav aria-label={t("Əsas menyu","Main menu")} className="hidden items-center gap-6 text-sm font-medium lg:flex">
              {main.slice(0,2).map(navigation)}
              <details className="group relative" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}
                onKeyDown={e=>{if(e.key==="Escape")e.currentTarget.open=false}}>
                <summary className="flex cursor-pointer list-none items-center gap-1">{main[2][1]} <ChevronDown size={14} className="transition-transform group-open:rotate-180"/></summary>
                <div className="absolute left-0 top-full mt-4 grid w-72 gap-1 rounded-2xl border bg-card p-4 shadow-xl" onClick={e=>{const menu=e.currentTarget.closest("details");if(menu)menu.open=false}}>
                  {navigation(main[2])}
                  {services.map(i=>navigation(["/xidmetler/"+i.id,t(i.title,i.title_en||i.title)]))}
                  <hr/>{guide.slice(0,2).map(navigation)}
                </div>
              </details>
              {navigation(main[3])}
            </nav>
            <div className="flex items-center gap-2">
              <Link className={buttonVariants({variant:"ghost",className:"hidden! lg:inline-flex!"})} href="/kabinet">{signedIn?t("Kabinetim","My account"):t("Şəxsi kabinet","Account")}</Link>
              {path!=="/gorus"&&<Link className={buttonVariants({size:"sm",className:"hidden! lg:inline-flex!"})} href="/gorus">{t("Görüş al","Book a meeting")} <ArrowUpRight/></Link>}
              <Popover.Root>
                <Popover.Trigger aria-label={t("Dil və görünüş","Language and appearance")} className="cm-menu-button hidden lg:inline-flex">
                  <SlidersHorizontal size={16}/>{lang.toUpperCase()}<ChevronDown size={14}/>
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
              <Dialog open={more} onOpenChange={setMore}>
                <DialogTrigger aria-label={t("Menyu","Menu")} className="cm-menu-button inline-flex lg:hidden"><Menu size={18}/>{t("Menyu","Menu")}</DialogTrigger>
                <DialogContent className="workspace-more-sheet max-h-[85dvh] overflow-y-auto">
                  <DialogTitle className="cm-serif text-3xl">{t("Menyu","Menu")}</DialogTitle>
                  <nav aria-label={t("Əsas menyu","Main menu")} className="cm-menu-links">
                    {[...main.slice(0,2),...guide].map(navigation)}
                  </nav>
                  <div>
                    <h3 className="cm-kicker">{t("Dil və görünüş","Language and appearance")}</h3>
                    {settings}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
          {children}
        </main>
        <footer className="mt-12 border-t px-6 pt-10 pb-[calc(6rem+env(safe-area-inset-bottom))] text-sm lg:pb-10">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 md:grid-cols-4">
            <div className="col-span-2 md:col-span-1"><Brand/><p className="mt-3">Çinarə Məmmədova</p><p className="mt-2 text-muted-foreground">CM · {new Date().getFullYear()}</p></div>
            <nav className="grid content-start">{main.map(navigation)}</nav>
            <nav className="grid content-start">{guide.map(navigation)}</nav>
            <div className="col-span-2 grid content-start break-words md:col-span-1">
              {navigation(["/gorus",t("Görüş al","Book a meeting")])}
              {navigation(["/kabinet",t("Şəxsi kabinet","Account")])}
              {contacts.map(i=><div key={i.id} className="mt-3">
                <p className="text-xs text-muted-foreground">{t(i.title,i.title_en||i.title)}</p>
                {i.link&&i.link.startsWith("https://")?<a target="_blank" rel="noreferrer" className="underline underline-offset-4" href={i.link}>{t(i.body,i.body_en||i.body)} ↗</a>:t(i.body,i.body_en||i.body)}
              </div>)}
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
