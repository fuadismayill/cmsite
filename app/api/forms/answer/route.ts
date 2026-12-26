import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPABASE_URL = "https://ktrprrplobzkjpbzkxab.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_-RTvwkHTL6EM-Vi4qS5-vw_4HJmcn3U";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

function client(key: string, accessToken?: string) {
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    ...(accessToken ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } } : {}),
  });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  let originMatches = false;
  try { originMatches = !!origin && new URL(origin).origin === request.nextUrl.origin; } catch {}
  if (!originMatches) return json({ error: "Origin yoxlaması uğursuz oldu." }, 403);

  const secret = process.env.SUPABASE_SECRET_KEY;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !turnstileSecret) {
    return json({ error: "Server təhlükəsizlik konfiqurasiyası tamamlanmayıb." }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > 120_000) {
    return json({ error: "Sorğu çox böyükdür." }, 413);
  }

  let body: any;
  try {
    // Enforce the limit while streaming; checking after request.text() would still
    // allow an oversized body to be fully buffered in memory.
    const reader = request.body?.getReader();
    if (!reader) return json({ error: "Sorğu gövdəsi boşdur." }, 400);
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 120_000) {
        await reader.cancel();
        return json({ error: "Sorğu çox böyükdür." }, 413);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch { return json({ error: "Yanlış sorğu formatı." }, 400); }
  if (!body || typeof body !== "object" || !UUID.test(body.formId || "") ||
      !UUID.test(body.nonce || "") || !body.answers || typeof body.answers !== "object" ||
      Array.isArray(body.answers) || JSON.stringify(body.answers).length > 100_000) {
    return json({ error: "Sorğu məlumatları düzgün deyil." }, 400);
  }

  const publicClient = client(SUPABASE_PUBLISHABLE_KEY);
  const { data: publicForms, error: publicFormError } = await publicClient.rpc("read_forms", { target: body.formId });
  let form = !publicFormError && Array.isArray(publicForms)
    ? publicForms.find((item: any) => item.id === body.formId && item.anonymous === true)
    : undefined;
  let submissionClient;
  let submitter: string | null = null;

  if (form) {
    if (typeof body.captchaToken !== "string" || body.captchaToken.length < 10 || body.captchaToken.length > 4096) {
      return json({ error: "Göndərməzdən əvvəl CAPTCHA təsdiqini tamamlayın." }, 400);
    }

    // On Vercel, x-real-ip is supplied by the trusted edge. Do not use the
    // first x-forwarded-for value: clients can prepend spoofed values there.
    const edgeIp = request.headers.get("x-real-ip")?.trim();
    const ip = edgeIp && edgeIp.length <= 64 ? edgeIp : "unknown";
    const verifyBody = new URLSearchParams({
      secret: turnstileSecret,
      response: body.captchaToken,
      idempotency_key: body.nonce,
    });
    if (ip !== "unknown") verifyBody.set("remoteip", ip);
    let verification: any;
    try {
      const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: verifyBody,
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return json({ error: "CAPTCHA xidməti hazırda əlçatan deyil." }, 503);
      verification = await response.json();
    } catch {
      return json({ error: "CAPTCHA yoxlaması zamanı bağlantı xətası oldu." }, 503);
    }
    if (verification?.success !== true ||
        !["chinaramammadova.com", "www.chinaramammadova.com", "forms.chinaramammadova.com"].includes(verification.hostname)) {
      return json({ error: "CAPTCHA təsdiqi keçmədi. Yenidən cəhd edin." }, 403);
    }

    // Invalid CAPTCHA attempts must not consume the legitimate submission quota.
    const bucket = createHmac("sha256", secret).update(`cm-form:v1:${body.formId}:${ip}`).digest("hex");
    const { data: allowed, error: rateError } = await client(secret).rpc("consume_form_rate_limit", { bucket });
    if (rateError) return json({ error: "Göndəriş limiti yoxlanıla bilmədi." }, 503);
    if (allowed !== true) return json({ error: "Çox sayda cəhd edildi. 15 dəqiqə sonra yenidən yoxlayın." }, 429);

    submissionClient = client(secret);
  } else {
    const authorization = request.headers.get("authorization") || "";
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) return json({ error: "Sorğu mövcud deyil və ya bu sorğu üçün pasiyent hesabına giriş tələb olunur." }, 404);
    const { data: authData, error: authError } = await publicClient.auth.getUser(match[1]);
    if (authError || !authData.user) return json({ error: "Sessiya etibarsızdır. Yenidən daxil olun." }, 401);
    const userClient = client(SUPABASE_PUBLISHABLE_KEY, match[1]);
    const { data: assignedForms, error: assignedError } = await userClient.rpc("read_forms", { target: null });
    if (assignedError || !Array.isArray(assignedForms) ||
        !assignedForms.some((item: any) => item.id === body.formId && item.anonymous === false)) {
      return json({ error: "Sorğu mövcud deyil və ya bağlanıb." }, 404);
    }
    submitter = authData.user.id;
    submissionClient = client(secret);
  }

  const { error } = await submissionClient.rpc("answer_form", {
    target: body.formId,
    nonce: body.nonce,
    answers: body.answers,
    submitter,
  });
  if (error) {
    const message = error.message || "";
    if (/closed|unavailable|full|deadline/i.test(message)) return json({ error: "Sorğu artıq açıq deyil." }, 409);
    if (/invalid|missing|range|schema/i.test(message)) return json({ error: "Cavab məlumatları düzgün deyil." }, 400);
    return json({ error: "Cavabı saxlamaq mümkün olmadı." }, 500);
  }
  return json({ ok: true });
}
