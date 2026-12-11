import { afterEach, describe, expect, it, vi } from "vitest";

const mockCreateClient = vi.hoisted(() => vi.fn(() => ({ fake: "client" })));

vi.mock("@supabase/supabase-js", () => ({
  createClient: mockCreateClient,
}));

describe("supabase client (main-site account system)", () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    mockCreateClient.mockClear();
  });

  it("creates the client with PKCE, detectSessionInUrl, and a persisted auto-refreshing session", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://freqksgnswajwhfbubec.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    await import("../lib/supabase");
    expect(mockCreateClient).toHaveBeenCalledTimes(1);
    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://freqksgnswajwhfbubec.supabase.co",
      "sb_publishable_test",
      {
        auth: {
          flowType: "pkce",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      },
    );
  });

  it("strips surrounding quotes from env values instead of crashing", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", '"https://freqksgnswajwhfbubec.supabase.co"');
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", '"sb_publishable_test"');
    const mod = await import("../lib/supabase");
    expect(mod.supabaseConfigured).toBe(true);
    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://freqksgnswajwhfbubec.supabase.co",
      "sb_publishable_test",
      expect.anything(),
    );
  });

  it("creates no client when the URL is invalid, so public pages still load", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "not a url");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    const mod = await import("../lib/supabase");
    expect(mod.supabaseConfigured).toBe(false);
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it("creates no client when the env vars are missing, so public pages still load", async () => {
    await import("../lib/supabase");
    expect(mockCreateClient).not.toHaveBeenCalled();
  });
});
