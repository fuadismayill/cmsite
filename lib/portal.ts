import { createClient, type SupabaseClient } from "@supabase/supabase-js";
const projectUrl = "https://ktrprrplobzkjpbzkxab.supabase.co";
const publicKey = "sb_publishable_-RTvwkHTL6EM-Vi4qS5-vw_4HJmcn3U";

export async function socialProviders(signal: AbortSignal) {
  const response = await fetch(projectUrl + "/auth/v1/settings", {
    headers: { apikey: publicKey }, signal, cache: "no-store",
  });
  if (!response.ok) return [];
  const settings = await response.json();
  return (["google", "apple"] as const).filter(name => settings.external?.[name] === true);
}

let instance: SupabaseClient | undefined;
export function database() {
  return (instance ??= createClient(
    projectUrl,
    publicKey,
    {
      auth: {
        flowType: "pkce",
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    },
  ));
}
