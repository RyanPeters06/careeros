import { z } from "zod";

/**
 * Public env: inlined into the browser bundle. Only values that are safe to expose
 * belong here (the Supabase anon key is safe because every table has RLS).
 */
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_AUTH_GOOGLE_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

/** Server-only env. Never prefix these with NEXT_PUBLIC_. */
export const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function formatError(scope: string, error: z.ZodError): Error {
  const fields = error.issues.map((i) => i.path.join(".")).join(", ");
  return new Error(`Invalid ${scope} environment variables: ${fields}. See .env.example.`);
}

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(source);
  if (!result.success) throw formatError("public", result.error);
  return result.data;
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) throw formatError("server", result.error);
  return result.data;
}

/**
 * Next.js only inlines NEXT_PUBLIC_ values that are referenced literally, so list them here.
 * Parsed lazily so `next build` doesn't require real values.
 */
export function publicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_AUTH_GOOGLE_ENABLED: process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED,
  });
}
