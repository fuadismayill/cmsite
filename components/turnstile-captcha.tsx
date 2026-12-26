"use client";

import { useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    callback: (token: string) => void;
    "expired-callback"?: () => void;
    "error-callback"?: (code?: string) => void;
    theme?: "auto" | "light" | "dark";
    appearance?: "always" | "execute" | "interaction-only";
  }) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
};

declare global { interface Window { turnstile?: TurnstileApi } }

export function TurnstileCaptcha({siteKey,resetKey,onVerify,onReset}:{
  siteKey:string; resetKey:number; onVerify:(token:string)=>void; onReset:()=>void;
}) {
  const host=useRef<HTMLDivElement>(null);
  const widget=useRef<string|null>(null);
  const verify=useRef(onVerify);
  const reset=useRef(onReset);
  const [error,setError]=useState("");
  const [ready,setReady]=useState(false);

  useEffect(()=>{verify.current=onVerify;reset.current=onReset},[onVerify,onReset]);

  useEffect(()=>{
    if(!siteKey||!host.current)return;
    let cancelled=false;
    let script:HTMLScriptElement|null=null;
    const render=()=>{
      if(cancelled||!window.turnstile||!host.current||widget.current)return;
      try{
        widget.current=window.turnstile.render(host.current,{
          sitekey:siteKey,theme:"auto",appearance:"always",
          callback:(token)=>{setError("");verify.current(token)},
          "expired-callback":()=>reset.current(),
          "error-callback":(code)=>{reset.current();setError(code?"Cloudflare CAPTCHA xətası: "+code:"Cloudflare CAPTCHA təsdiqi uğursuz oldu.")},
        });
        setError("");
      }catch(e){setError(e instanceof Error?e.message:"Turnstile başlatmaq mümkün olmadı.")}
    };
    const loaded=()=>{
      if(cancelled)return;
      if(window.turnstile){setReady(true);render()}
      else setError("Cloudflare skripti yükləndi, lakin Turnstile API əlçatan deyil.");
    };
    const failed=()=>{if(!cancelled)setError("Cloudflare Turnstile skripti yüklənmədi. Şəbəkə və ya CSP sorğunu bloklaya bilər.")};
    if(window.turnstile){setReady(true);render()}
    else{
      script=document.querySelector<HTMLScriptElement>('script[data-cm-turnstile="true"]');
      if(!script){
        script=document.createElement("script");
        script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async=true;script.defer=true;script.dataset.cmTurnstile="true";
      }
      script.addEventListener("load",loaded);
      script.addEventListener("error",failed);
      if(!script.isConnected)document.head.appendChild(script);
      if(window.turnstile)loaded();
    }
    return ()=>{
      cancelled=true;
      script?.removeEventListener("load",loaded);
      script?.removeEventListener("error",failed);
      if(widget.current&&window.turnstile){window.turnstile.remove(widget.current);widget.current=null}
    };
  },[siteKey]);

  useEffect(()=>{
    if(resetKey>0&&widget.current&&window.turnstile)window.turnstile.reset(widget.current);
  },[resetKey]);

  if(!siteKey)return <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">CAPTCHA açarı tapılmadı. NEXT_PUBLIC_TURNSTILE_SITE_KEY konfiqurasiyasını yoxlayın.</p>;
  return <div className="flex min-h-[66px] flex-col items-center justify-center gap-1" aria-label="Cloudflare Turnstile verification">
    <div ref={host}/>
    {error&&<p role="alert" className="max-w-full text-center text-xs text-destructive">{error}</p>}
    {!ready&&!error&&<p role="status" className="text-xs text-muted-foreground">CAPTCHA yüklənir…</p>}
  </div>;
}
