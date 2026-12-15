import { describe, expect, it } from "vitest";
import { isPublicPath } from "./proxy";

describe("isPublicPath", () => {
  it.each(["/login", "/auth/callback", "/auth/error"])("allows %s", (p) => {
    expect(isPublicPath(p)).toBe(true);
  });

  it.each(["/", "/kb", "/loginx", "/authors", "/settings"])("protects %s", (p) => {
    expect(isPublicPath(p)).toBe(false);
  });
});
