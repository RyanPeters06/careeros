import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  it("keeps same-origin paths", () => {
    expect(safeRedirectPath("/kb?tag=react")).toBe("/kb?tag=react");
  });

  it.each([null, undefined, "", "https://evil.com", "//evil.com", "/\\evil.com", "kb"])(
    "falls back to / for %s",
    (input) => {
      expect(safeRedirectPath(input)).toBe("/");
    },
  );
});
