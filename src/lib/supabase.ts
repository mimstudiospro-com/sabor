import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

// Env values pasted with surrounding quotes/whitespace (a real past
// incident) must not reach createClient: an invalid URL throws at
// module load and white-screens the whole site. Sanitize, validate,
// and fall back to "unconfigured" (public pages still load) instead.
function cleanEnv(value: string | undefined): string | undefined {
  const cleaned = value?.trim().replace(/^["']|["']$/g, "").trim();
  return cleaned || undefined;
}
function validUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? value : undefined;
  } catch {
    return undefined;
  }
}
const url = validUrl(cleanEnv(import.meta.env.VITE_SUPABASE_URL as string | undefined));
const key = cleanEnv(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined);

/** True only when both env vars are set. */
export const supabaseConfigured = Boolean(url && key);

/**
 * Null when unconfigured — the app must not crash, it just shows the
 * empty state with reviews disabled.
 *
 * Auth is PKCE, not implicit: the Google OAuth callback arrives as a
 * `?code=` query param. The hash router owns the URL fragment, so an
 * `#access_token` fragment would break routing. `detectSessionInUrl`
 * exchanges that `?code=` for a session when the client is created
 * (before the app renders), so a returning OAuth user is signed in
 * on load — `getSession()` awaits that exchange.
 */
export const supabase: SupabaseClient | null =
  supabaseConfigured && url && key
    ? createClient(url, key, {
        auth: {
          flowType: "pkce",
          detectSessionInUrl: true,
          // Explicit (these are also the supabase-js defaults): the
          // session survives reloads and refreshes itself, so signing
          // in once on this site keeps the main-site account signed in.
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;
