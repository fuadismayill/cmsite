import type { Metadata, Viewport } from "next";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/montserrat";
import "./globals.css";
import "./newyear.css";
import "./journal.css";
import {database} from "@/lib/portal"
import {entries} from "@/lib/public-content";
import { LangProvider } from "@/lib/psystat/i18n";
import { PortalShell } from "@/components/portal-shell";
import { ButtonFillEffect } from "@/components/psystat/button-fill-effect";
import { Analytics } from "@vercel/analytics/next";
import { ServiceWorkerUpdate } from "@/components/psystat/service-worker-update";

export const metadata: Metadata = {
  title: "Çinarə Məmmədova · Psixoloq",
  description:
    "Görüş üçün müraciət edin, məqalələri oxuyun və şəxsi nəticələrinizə baxın.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#fbf1f3",
};
export default async function Layout({ children }: { children: React.ReactNode }) {
  const [{items},{data:channels}]=await Promise.all([
    entries(),
    database().from("cm_channels").select("channel,announcement,maintenance").in("channel",["portal","forms"]).abortSignal(AbortSignal.timeout(4000))
  ])
  const links=items.filter(item=>["service","social","contact"].includes(item.kind))
  return (
    <html lang="az" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const r=document.documentElement,t=localStorage.getItem('psystat_theme');r.classList.add((t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))?'dark':'light');if(localStorage.getItem('psystat-newyear')==='1')r.dataset.theme='newyear'}catch(e){}`,
          }}
        />
      </head>
      <body className="antialiased">
        <LangProvider>
          <PortalShell links={links} channels={channels??[]}>{children}</PortalShell>
          <ServiceWorkerUpdate />
        </LangProvider>
        <ButtonFillEffect />
        <Analytics />
      </body>
    </html>
  );
}
