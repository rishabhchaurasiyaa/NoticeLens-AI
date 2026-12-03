import { describe, expect, it } from "vitest";
import { SafeHttpUrlSchema, isSafeHttpUrl, normalizeSafeHttpUrl } from "./url.js";

describe("URL validation", () => {
  it("accepts valid absolute HTTP and HTTPS URLs", () => {
    expect(isSafeHttpUrl("http://campus.example.edu/notices/123")).toBe(true);
    expect(isSafeHttpUrl("https://events.example.edu/register?track=ai")).toBe(true);
    expect(SafeHttpUrlSchema.safeParse("https://events.example.edu/register").success).toBe(true);
    expect(normalizeSafeHttpUrl("  https://events.example.edu  ")).toBe(
      "https://events.example.edu/",
    );
  });

  it("rejects javascript:, data:, file:, and other non-HTTP schemes", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("JAVASCRIPT:void(0)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("file:///C:/Windows/System32")).toBe(false);
    expect(isSafeHttpUrl("ftp://files.example.edu/notice.pdf")).toBe(false);
    expect(SafeHttpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
  });

  it("rejects malformed, relative, empty, and whitespace-containing URLs", () => {
    expect(isSafeHttpUrl("")).toBe(false);
    expect(isSafeHttpUrl("/relative/path")).toBe(false);
    expect(isSafeHttpUrl("not a url")).toBe(false);
    expect(isSafeHttpUrl("https://example.com/has space")).toBe(false);
    expect(normalizeSafeHttpUrl("javascript:alert(1)")).toBeNull();
  });
});
