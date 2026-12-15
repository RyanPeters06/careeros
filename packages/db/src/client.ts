import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

let cached: Database | undefined;

/**
 * Server-only Drizzle client.
 *
 * IMPORTANT: this connects as the database owner role, which BYPASSES row-level security.
 * Every query made with it must filter by the signed-in user's id explicitly. RLS policies
 * still protect the Supabase REST/Realtime APIs that the browser can reach with the anon key.
 * TODO(M1): add a helper that runs queries inside a transaction as `authenticated` with the
 * user's JWT claims set, so RLS applies to app queries too (defense in depth).
 */
export function getDb(url = process.env.DATABASE_URL): Database {
  if (cached) return cached;
  if (!url) throw new Error("DATABASE_URL is not set");
  // `prepare: false` is required for Supabase's transaction-mode pooler (port 6543).
  const client = postgres(url, { prepare: false, max: 5 });
  cached = drizzle(client, { schema });
  return cached;
}
