import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv, publicEnvSchema, serverEnvSchema } from "./env";

const validPublic = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
};

describe("env", () => {
  it("parses valid public env and defaults Google auth to off", () => {
    expect(parsePublicEnv(validPublic)).toEqual({
      ...validPublic,
      NEXT_PUBLIC_AUTH_GOOGLE_ENABLED: false,
    });
  });

  it("enables Google auth only for the exact string 'true'", () => {
    expect(
      parsePublicEnv({ ...validPublic, NEXT_PUBLIC_AUTH_GOOGLE_ENABLED: "true" })
        .NEXT_PUBLIC_AUTH_GOOGLE_ENABLED,
    ).toBe(true);
  });

  it("names the missing variable without echoing values", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co" })).toThrow(
      /NEXT_PUBLIC_SUPABASE_ANON_KEY/,
    );
    expect(() => parseServerEnv({ DATABASE_URL: "not a url secret123" })).not.toThrow(/secret123/);
  });

  it("requires DATABASE_URL on the server", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
  });

  it("keeps every server variable out of NEXT_PUBLIC_", () => {
    for (const key of Object.keys(serverEnvSchema.shape)) {
      expect(key.startsWith("NEXT_PUBLIC_"), key).toBe(false);
    }
  });

  it("exposes only an allowlisted set of public variables", () => {
    expect(Object.keys(publicEnvSchema.shape).sort()).toEqual([
      "NEXT_PUBLIC_AUTH_GOOGLE_ENABLED",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "NEXT_PUBLIC_SUPABASE_URL",
    ]);
  });
});
