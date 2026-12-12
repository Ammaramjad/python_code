import { afterAll, beforeAll, expect, it } from "vitest";
import { sql, resetLocalForTests } from "../src/lib/db";
import { seedSamplesIfEmpty } from "../src/lib/sample";
import { runAgent } from "../src/lib/moderate";

beforeAll(async () => {
  process.env.FORMOSA_SEED_SAMPLES = "1";
  delete process.env.DATABASE_URL;
  await resetLocalForTests();
  await seedSamplesIfEmpty();
});

afterAll(async () => {
  await resetLocalForTests();
});

it("seeds labelled samples and keeps reviews pending when inserted that way", async () => {
  const samples = await sql<{ n: string }>("select count(*)::text as n from reviews where is_sample = true");
  expect(Number(samples[0].n)).toBeGreaterThan(0);
  const real = await sql<{ n: string }>("select count(*)::text as n from reviews where is_sample = false");
  expect(Number(real[0].n)).toBe(0);
});

it("runs an agent into a draft without creating a review", async () => {
  const before = await sql<{ n: string }>("select count(*)::text as n from reviews");
  const result = await runAgent("qa_checker");
  expect(result.ok).toBe(true);
  const after = await sql<{ n: string }>("select count(*)::text as n from reviews");
  expect(after[0].n).toBe(before[0].n);
  const drafts = await sql("select id from ai_drafts where role = 'qa_checker'");
  expect(drafts.length).toBeGreaterThan(0);
});
