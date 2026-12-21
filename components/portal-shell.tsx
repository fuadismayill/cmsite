"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  House,
  CalendarRange,
  BookOpenText,
  CircleUserRound,
  Ellipsis,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/psystat/i18n";
import { ThemeToggle } from "./psystat/theme-toggle";
import { NewYearToggle } from "./psystat/newyear-toggle";
import { NewYearHat } from "./psystat/newyear-decor";
import { LanguageToggle } from "./psystat/language-toggle";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { database } from "@/lib/portal";
export const routes = [
  { href: "/", az: "Ana səhifə", en: "Home", short: "Ana", icon: House },
  {
    href: "/gorus",
    az: "Görüş",
    en: "Appointments",
    short: "Görüş",
    icon: CalendarRange,
  },
  {
    href: "/meqaleler",
    az: "Məqalələr",
    en: "Articles",
    short: "Məqalələr",
    icon: BookOpenText,
  },
  {
    href: "/kabinet",
    az: "Şəxsi kabinet",
    en: "My account",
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
export function PortalShell({ children }: { children: React.ReactNode }) {
  const { t } = useLang(),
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
  const current = routes.find((r) => r.href === path) ?? routes[0];
  const settings = (
    <div className="grid gap-4">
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
        <header className="workspace-topbar sticky top-[env(safe-area-inset-top)] z-20 border-b border-border/60 bg-background/90 backdrop-blur-md">
          <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-5">
              <Brand />
              <nav aria-label={t("Əsas menyu","Main menu")} className="hidden items-center gap-4 md:flex">
                <Link className="text-sm font-medium hover:text-primary" href="/#haqqinda">{t("Haqqında","About")}</Link>
                <Link className="text-sm font-medium hover:text-primary" href="/gorus" aria-current={path==="/gorus"?"page":undefined}>{t("Görüşlər","Appointments")}</Link>
                <Link className="text-sm font-medium hover:text-primary" href="/meqaleler" aria-current={path==="/meqaleler"?"page":undefined}>{t("Məqalələr","Articles")}</Link>
              </nav>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link className={buttonVariants({variant:"ghost"})} href="/kabinet">{t("Kabinet","Account")}</Link>
              <Link className={buttonVariants({size:"sm",className:"hidden sm:inline-flex"})} href="/gorus">{t("Görüş üçün müraciət","Request an appointment")}</Link>
              <div className="hidden lg:flex lg:items-center lg:gap-2"><LanguageToggle/><ThemeToggle/><NewYearToggle/></div>
              <Dialog open={more} onOpenChange={setMore}>
                <DialogTrigger aria-label={t("Menyu","Menu")} className="grid size-10 place-items-center rounded-xl border bg-card lg:hidden"><Ellipsis size={20}/></DialogTrigger>
                <DialogContent className="workspace-more-sheet">
                  <DialogTitle>{t("Menyu","Menu")}</DialogTitle>
                  <nav aria-label={t("Əsas menyu","Main menu")} className="mb-4 grid gap-1">
                    {[{href:"/#haqqinda",label:t("Haqqında","About")},{href:"/gorus",label:t("Görüşlər","Appointments")},{href:"/meqaleler",label:t("Məqalələr","Articles")}].map(item=><Link key={item.href} onClick={()=>setMore(false)} className="rounded-lg px-3 py-2.5 hover:bg-accent" href={item.href}>{item.label}</Link>)}
                  </nav>
                  {settings}
                </DialogContent>
              </Dialog>
            </div>
          </div>
          {path!=="/gorus" && <div className="px-4 pb-2 sm:hidden"><Link href="/gorus" className={buttonVariants({size:"sm","className":"w-full"})}>{t("Görüş üçün müraciət","Request an appointment")}</Link></div>}
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 px-4 py-6 pb-8 sm:px-6 lg:px-8 lg:py-9">
          {children}
        </main>
        <footer className={cn("border-t border-border/60 px-6 py-4 text-center text-xs text-muted-foreground", signedIn && path==="/kabinet" && "pb-[calc(env(safe-area-inset-bottom)+6rem)] lg:pb-4")}>CM · {new Date().getFullYear()}</footer>
      </div>
      {signedIn && path==="/kabinet" && <nav aria-label={t("Kabinet menyusu","Account navigation")} className="winter-dock workspace-mobile-nav fixed inset-x-3 z-30 mx-auto max-w-md rounded-[1.75rem] border border-border/70 bg-card/95 p-1.5 shadow-lg backdrop-blur-md lg:hidden">
        <div className="relative isolate grid grid-cols-4">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 -z-10 w-1/4 rounded-full bg-primary/15 cm-prism-dock-slider transition-transform motion-reduce:transition-none"
            style={{
              transform:
                "translateX(" +
                100 * routes.indexOf(current) +
                "%)",
            }}
          />
          {routes.map(({ href, short, en, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === path ? "page" : undefined}
              className={cn(
                "cm-prism-nav flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                path === href ? "text-primary" : "text-muted-foreground",
              )}
            >
              <span data-ui-nav-icon="" aria-hidden="true"><Icon /></span>
              {t(short, en)}
            </Link>
          ))}
        </div>
      </nav>}
    </div>
  );
}
