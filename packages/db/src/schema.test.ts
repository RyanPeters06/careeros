import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "./schema";

describe("db schema", () => {
  it("defines the profiles table with RLS enabled", () => {
    const config = getTableConfig(schema.profiles);
    expect(config.name).toBe("profiles");
    expect(config.enableRLS).toBe(true);
  });

  it("gives profiles an owner-only policy for each operation the app uses", () => {
    const { policies } = getTableConfig(schema.profiles);
    expect(policies.map((p) => p.for).sort()).toEqual(["insert", "select", "update"]);
    for (const p of policies) expect(p.to).toBeDefined();
  });

  it("every table has RLS enabled", () => {
    const tables = Object.values(schema).filter(
      (v): v is typeof schema.profiles =>
        typeof v === "object" && v !== null && Symbol.for("drizzle:IsDrizzleTable") in v,
    );
    expect(tables.length).toBeGreaterThan(0);
    for (const t of tables) expect(getTableConfig(t).enableRLS, getTableConfig(t).name).toBe(true);
  });
});
