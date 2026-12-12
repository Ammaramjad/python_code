import { describe, expect, it } from "vitest";
import { AGENT_ROLES, agentDraftIsAllowed, agentMayRun, nextRun } from "../src/lib/agents";
import { rateLimit } from "../src/lib/rate-limit";
import {
  averageRating,
  checkImage,
  checkPassword,
  linkCount,
  pageCount,
  ratingAfterPaymentAttempt,
  ratingDistribution,
  safeHttpUrl,
  slugify,
} from "../src/lib/validate";
import { CITIES } from "../src/lib/catalog";

describe("catalog and ratings", () => {
  it("covers 22 Taiwan cities and counties", () => {
    expect(CITIES).toHaveLength(22);
  });
  it("distributes ratings and ignores payment", () => {
    expect(ratingDistribution([5, 5, 1])).toEqual([1, 0, 0, 0, 2]);
    expect(averageRating([5, 4])).toBe(4.5);
    expect(ratingAfterPaymentAttempt(3)).toBe(3);
    expect(pageCount(0, 8)).toBe(1);
    expect(pageCount(9, 8)).toBe(2);
  });
});

describe("validation and agents", () => {
  it("rejects bad urls, images, and passwords", () => {
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("https://example.com/a")).toContain("https://");
    expect(checkImage("image/png", 100)).toBe(true);
    expect(checkImage("text/html", 100)).toBe(false);
    expect(checkPassword("short")).toBe(false);
    expect(linkCount("see https://a.com and https://b.com and https://c.com")).toBe(3);
    expect(slugify("Hello Taipei")).toBe("hello-taipei");
  });
  it("limits agent spend and blocks review invention language", () => {
    expect(AGENT_ROLES).toHaveLength(6);
    expect(agentMayRun(20, "entrepreneur")).toBe(false);
    expect(agentMayRun(0, "qa_checker")).toBe(true);
    expect(agentDraftIsAllowed("Draft a category note from on-site counts.")).toBe(true);
    expect(agentDraftIsAllowed("publish review as if a customer visited")).toBe(false);
    expect(nextRun(new Date("2026-01-01T00:00:00Z"), 6).toISOString()).toBe("2026-01-01T06:00:00.000Z");
  });
  it("rate limits a key", () => {
    const key = `k-${Math.random()}`;
    expect(rateLimit(key, 2, 1000, 10)).toBe(true);
    expect(rateLimit(key, 2, 1000, 11)).toBe(true);
    expect(rateLimit(key, 2, 1000, 12)).toBe(false);
  });
});
