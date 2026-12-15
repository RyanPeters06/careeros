import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load the repo-root .env so `pnpm db:migrate` works from the root.
config({ path: "../../.env" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  // Supabase owns the auth/storage schemas and the anon/authenticated/service roles.
  schemaFilter: ["public"],
  entities: { roles: { provider: "supabase" } },
  dbCredentials: {
    // Migrations need a session (not transaction-pooled) connection.
    url: process.env.DATABASE_URL_MIGRATE ?? process.env.DATABASE_URL ?? "",
  },
});
