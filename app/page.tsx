"use client";
import { useEffect, useState } from "react";
import { database } from "@/lib/portal";
import Link from "next/link";
import { ArrowRight, CalendarRange, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useLang } from "@/lib/psystat/i18n";
export default function Home() {
  const { t } = useLang();
  const [article,setArticle]=useState<{title:string;body:string}|null>(null);
  useEffect(()=>{let active=true;void database().from("portal_articles").select("title,body").order("published_at",{ascending:false}).limit(1).maybeSingle().then(({data})=>{if(active&&data)setArticle(data)});return()=>{active=false}},[]);
  return (
    <div className="mx-auto grid max-w-6xl gap-12 pb-6 sm:gap-16">
      <section className="cm-prism-hero relative isolate overflow-hidden rounded-[2rem] border border-primary/15 bg-gradient-to-br from-card via-card to-primary/18 px-6 py-10 sm:px-12 sm:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/2 -z-10 aspect-square w-[35rem] -translate-y-1/2 rounded-full border border-primary/15 bg-primary/5 ring-[45px] ring-primary/5 after:absolute after:inset-20 after:rounded-full after:border after:border-primary/20 lg:right-[-10rem]" />
        <div className="max-w-2xl">
          <p className="cm-prism-accent-text mb-5 text-sm font-semibold text-primary">{t("Psixoloq · Çinarə Məmmədova","Psychologist · Chinara Mammadova")}</p>
          <h1 className="text-balance text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">{t("Çinarə Məmmədova ilə psixoloji görüş","Meet with psychologist Chinara Mammadova")}</h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">{t("Psixoloqla görüş üçün sizə uyğun vaxtı seçin və sorğunuzun vəziyyətini şəxsi kabinetdən izləyin.","Choose a time that works for you and track your appointment request in your account.")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/gorus" className={buttonVariants({size:"lg",className:"min-h-12"})}><CalendarRange />{t("Görüş üçün müraciət","Request an appointment")}<ArrowRight /></Link>
            <Link href="/kabinet" className={buttonVariants({variant:"outline",size:"lg",className:"min-h-12"})}>{t("Şəxsi kabinet","My account")}</Link>
          </div>
        </div>
      </section>
      <section id="haqqinda" className="grid scroll-mt-36 gap-4 border-y border-border/70 py-8 sm:grid-cols-[1fr_1.5fr]" aria-labelledby="about-title">
        <h2 id="about-title" className="text-2xl font-semibold tracking-tight">{t("Çinarə haqqında","About Chinara")}</h2>
        <div className="max-w-xl space-y-3 text-sm leading-7 text-muted-foreground">
          <p>{t("Çinarə Məmmədova psixoloqdur. Görüşlər üçün onlayn və ya üz-üzə formata üstünlük verdiyinizi kabinetdə bildirə bilərsiniz.","Chinara Mammadova is a psychologist. In your account, you can indicate whether you prefer to meet online or in person.")}</p>
          <p>{t("İlk görüşdə nədən danışmaq istədiyinizi və görüşdən gözləntinizi Çinarə ilə müzakirə edə bilərsiniz.","At the first meeting, you can talk with Chinara about what brings you in and what you hope to get from the appointment.")}</p>
        </div>
      </section>
      <section className="rounded-3xl border bg-card p-6 sm:p-8" aria-labelledby="first-visit">
        <h2 id="first-visit" className="text-2xl font-semibold tracking-tight">{t("Görüş necə ayarlanır?","How do appointments work?")}</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {[
            {Icon:CalendarRange,title:t("Boş saatı seçin","Choose an available time"),body:t("Bakı vaxtı ilə göstərilən saatlardan sizə uyğun olanı seçin.","Choose from available times shown in Baku time.")},
            {Icon:Mail,title:t("Daxil olun və sorğunu göndərin","Sign in and send your request"),body:t("Yeni hesab yaradırsınızsa, e-poçtunuzu təsdiqləyin.","Confirm your email if you create an account.")},
            {Icon:CheckCircle2,title:t("Cavabı izləyin","Track the response"),body:t("Təsdiqi və ya yeni vaxt təklifini kabinetdə görün.","Check your account for confirmation or an alternative time.")},
          ].map(({Icon,title,body})=><li key={title}><Icon aria-hidden="true" className="cm-prism-accent-text mb-3 text-primary" size={22}/><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p></li>)}
        </ol>
      </section>
      <section className="grid gap-3" aria-labelledby="faq">
        <h2 id="faq" className="text-2xl font-semibold">{t("Tez-tez verilən suallar","Frequently asked questions")}</h2>
        {[[t("Seçdiyim saat dərhal təsdiqlənir?","Is my chosen time confirmed immediately?"),t("Çinarə görüşü təsdiqləyir və ya başqa vaxt təklif edir. Cavabı kabinetdə izləyə bilərsiniz.","Chinara confirms the appointment or proposes a different time. You can check the response in your account.")],[t("Görüş vaxtını dəyişə bilərəm?","Can I change my appointment time?"),t("Bəli. Kabinetdə görüşü açıb başqa boş saat təklif edə bilərsiniz.","Yes. Open the appointment in your account and request another available time.")]].map(([q,a])=><details key={q} className="rounded-xl border bg-card px-4 py-3"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-sm leading-6 text-muted-foreground">{a}</p></details>)}
      </section>
      {article && <section className="grid gap-3 border-t pt-6"><p className="text-sm font-medium text-primary">{t("Son məqalə","Latest article")}</p><h2 className="text-xl font-semibold">{article.title}</h2><p className="line-clamp-2 max-w-2xl text-sm text-muted-foreground">{article.body}</p><Link className="w-fit text-sm font-semibold text-primary underline" href="/meqaleler">{t("Məqalələrə bax","Browse articles")}</Link></section>}
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck aria-hidden="true" size={18}/>{t("Paylaşılan nəticələr şəxsi kabinetdə görünür.","Shared results are available in your private account.")}</p>
    </div>
  );
}
