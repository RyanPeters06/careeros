import { describe, expect, it } from "vitest";
import { isActive } from "./nav-items";

describe("isActive", () => {
  it("matches the dashboard only on /", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/", "/kb")).toBe(false);
  });

  it("matches sub-routes but not prefixes of other words", () => {
    expect(isActive("/kb", "/kb/123")).toBe(true);
    expect(isActive("/tailor", "/tailoring")).toBe(false);
  });
});
