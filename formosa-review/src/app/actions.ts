"use server";

import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { createSession, clearSession, currentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { readyDb } from "@/lib/queries";
import { moderate, resolveDispute, resolveReport, runAgent, runDueAgents, setStatus } from "@/lib/moderate";
import { rateLimit } from "@/lib/rate-limit";
import {
  checkImage,
  checkPassword,
  checkRating,
  checkText,
  isEmail,
  linkCount,
  normalizeEmail,
  safeHttpUrl,
  slugify,
} from "@/lib/validate";
import { AGENT_ROLES, type AgentRole } from "@/lib/agents";
import type { Locale } from "@/lib/catalog";

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function honeypot(form: FormData) {
  return String(form.get("company_website") ?? "") !== "";
}

export async function setLocale(locale: Locale) {
  const jar = await cookies();
  jar.set("locale", locale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
}

export async function registerAction(form: FormData) {
  if (honeypot(form)) redirect("/register?error=spam");
  if (!rateLimit(`reg:${await clientKey()}`, 5, 60 * 60 * 1000)) redirect("/register?error=rate");
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!isEmail(email) || !checkText(name, 1, 80) || !checkPassword(password)) redirect("/register?error=invalid");
  await readyDb();
  const existing = await sql("select id from users where email = $1", [email]);
  if (existing.length) redirect("/register?error=exists");
  const id = crypto.randomUUID();
  await sql("insert into users (id, email, password_hash, name, role) values ($1,$2,$3,$4,'reviewer')", [
    id,
    email,
    hashPassword(password),
    name,
  ]);
  await createSession(id);
  redirect("/account");
}

export async function loginAction(form: FormData) {
  if (!rateLimit(`login:${await clientKey()}`, 10, 15 * 60 * 1000)) redirect("/login?error=rate");
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const password = String(form.get("password") ?? "");
  await readyDb();
  const rows = await sql<{ id: string; password_hash: string }>(
    "select id, password_hash from users where email = $1",
    [email],
  );
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) redirect("/login?error=invalid");
  await createSession(user.id);
  redirect("/account");
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}

export async function setupAdmin(form: FormData) {
  const token = process.env.ADMIN_BOOTSTRAP_TOKEN?.trim();
  const provided = String(form.get("token") ?? "");
  await readyDb();
  const admins = await sql("select id from users where role = 'admin'");
  if (admins.length) redirect("/login");
  if (token && provided !== token) redirect("/setup?error=token");
  if (!token && process.env.NODE_ENV === "production" && process.env.DATABASE_URL) {
    redirect("/setup?error=token");
  }
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!isEmail(email) || !checkText(name, 1, 80) || !checkPassword(password)) redirect("/setup?error=invalid");
  const id = crypto.randomUUID();
  await sql("insert into users (id, email, password_hash, name, role) values ($1,$2,$3,$4,'admin')", [
    id,
    email,
    hashPassword(password),
    name,
  ]);
  await createSession(id);
  redirect("/admin");
}

export async function submitReview(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (honeypot(form)) redirect("/account?error=spam");
  if (!rateLimit(`review:${user.id}`, 5, 60 * 60 * 1000)) redirect("/account?error=rate");
  const slug = String(form.get("slug") ?? "");
  const rating = Number(form.get("rating"));
  const title = String(form.get("title") ?? "");
  const body = String(form.get("body") ?? "");
  if (!checkRating(rating) || !checkText(title, 4, 120) || !checkText(body, 30, 4000) || linkCount(body) > 2) {
    redirect(`/listing/${slug}/review?error=invalid`);
  }
  await readyDb();
  const listings = await sql<{ id: string; status: string }>(
    "select id, status from listings where slug = $1",
    [slug],
  );
  const listing = listings[0];
  if (!listing || listing.status !== "approved") redirect("/");
  const id = crypto.randomUUID();
  await sql(
    `insert into reviews (id, listing_id, user_id, rating, title, body, status, is_sample)
     values ($1,$2,$3,$4,$5,$6,'pending', false)`,
    [id, listing.id, user.id, rating, title.trim(), body.trim()],
  );
  const images = form.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);
  if (images.length > 3) redirect(`/listing/${slug}?notice=pending`);
  for (const image of images.slice(0, 3)) {
    if (!checkImage(image.type, image.size)) continue;
    const bytes = new Uint8Array(await image.arrayBuffer());
    await sql(
      "insert into review_images (id, review_id, mime, bytes, status) values ($1,$2,$3,$4,'pending')",
      [crypto.randomUUID(), id, image.type, bytes],
    );
  }
  redirect(`/listing/${slug}?notice=pending`);
}

export async function editReview(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const id = String(form.get("id") ?? "");
  const rating = Number(form.get("rating"));
  const title = String(form.get("title") ?? "");
  const body = String(form.get("body") ?? "");
  if (!checkRating(rating) || !checkText(title, 4, 120) || !checkText(body, 30, 4000)) redirect("/account?error=invalid");
  const rows = await sql<{ user_id: string; rating: number; title: string; body: string }>(
    "select user_id, rating, title, body from reviews where id = $1",
    [id],
  );
  const review = rows[0];
  if (!review || review.user_id !== user.id) redirect("/account?error=forbidden");
  await sql(
    "insert into review_edits (id, review_id, rating, title, body) values ($1,$2,$3,$4,$5)",
    [crypto.randomUUID(), id, review.rating, review.title, review.body],
  );
  await sql(
    "update reviews set rating = $1, title = $2, body = $3, status = 'pending', updated_at = now() where id = $4",
    [rating, title.trim(), body.trim(), id],
  );
  redirect("/account?notice=pending");
}

export async function createListing(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!rateLimit(`list:${user.id}`, 8, 60 * 60 * 1000)) redirect("/account?error=rate");
  const kind = String(form.get("kind") ?? "");
  const nameZh = String(form.get("name_zh") ?? "").trim();
  const nameEn = String(form.get("name_en") ?? "").trim();
  const city = String(form.get("city") ?? "");
  const category = String(form.get("category") ?? "");
  const summaryZh = String(form.get("summary_zh") ?? "").trim();
  const summaryEn = String(form.get("summary_en") ?? "").trim();
  const website = safeHttpUrl(String(form.get("website") ?? ""));
  if (
    !["business", "service", "product"].includes(kind) ||
    website === null ||
    !checkText(nameZh, 2, 80) ||
    !checkText(summaryZh, 10, 600)
  ) {
    redirect("/account?error=invalid");
  }
  await readyDb();
  const slugBase = slugify(nameEn || nameZh);
  const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;
  const id = crypto.randomUUID();
  await sql(
    `insert into listings (id, kind, slug, name_zh, name_en, city_slug, category_slug, summary_zh, summary_en, address, phone, website, status, is_sample)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pending', false)`,
    [
      id,
      kind,
      slug,
      nameZh,
      nameEn || nameZh,
      city,
      category,
      summaryZh,
      summaryEn || summaryZh,
      String(form.get("address") ?? "").slice(0, 200),
      String(form.get("phone") ?? "").slice(0, 40),
      website,
    ],
  );
  redirect("/account?notice=pending");
}

export async function claimListing(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const slug = String(form.get("slug") ?? "");
  const evidence = String(form.get("evidence") ?? "");
  if (!checkText(evidence, 20, 1000)) redirect(`/listing/${slug}?error=claim`);
  const rows = await sql<{ id: string }>("select id from listings where slug = $1", [slug]);
  if (!rows[0]) redirect("/");
  await sql(
    "insert into owner_claims (id, listing_id, user_id, evidence, status) values ($1,$2,$3,$4,'pending')",
    [crypto.randomUUID(), rows[0].id, user.id, evidence.trim()],
  );
  redirect(`/listing/${slug}?notice=claim`);
}

export async function respondToReview(form: FormData) {
  const user = await currentUser();
  if (!user || (user.role !== "owner" && user.role !== "admin")) redirect("/login");
  const reviewId = String(form.get("review_id") ?? "");
  const body = String(form.get("body") ?? "");
  if (!checkText(body, 10, 1500)) redirect("/account?error=invalid");
  const rows = await sql<{ owner_user_id: string | null }>(
    `select l.owner_user_id from reviews r join listings l on l.id = r.listing_id where r.id = $1`,
    [reviewId],
  );
  if (!rows[0] || (rows[0].owner_user_id !== user.id && user.role !== "admin")) redirect("/account?error=forbidden");
  await sql(
    "insert into business_responses (id, review_id, user_id, body, status) values ($1,$2,$3,$4,'pending')",
    [crypto.randomUUID(), reviewId, user.id, body.trim()],
  );
  redirect("/account?notice=pending");
}

export async function reportTarget(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!rateLimit(`report:${user.id}`, 10, 60 * 60 * 1000)) redirect("/account?error=rate");
  const targetType = String(form.get("target_type") ?? "");
  const targetId = String(form.get("target_id") ?? "");
  const reason = String(form.get("reason") ?? "");
  if (!["listing", "review"].includes(targetType) || !checkText(reason, 10, 800)) redirect("/account?error=invalid");
  await sql(
    "insert into reports (id, target_type, target_id, user_id, reason, status) values ($1,$2,$3,$4,$5,'open')",
    [crypto.randomUUID(), targetType, targetId, user.id, reason.trim()],
  );
  redirect("/account?notice=report");
}

export async function openDispute(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const reviewId = String(form.get("review_id") ?? "");
  const statement = String(form.get("statement") ?? "");
  if (!checkText(statement, 20, 1500)) redirect("/account?error=invalid");
  await sql(
    "insert into disputes (id, review_id, user_id, statement, status) values ($1,$2,$3,$4,'open')",
    [crypto.randomUUID(), reviewId, user.id, statement.trim()],
  );
  redirect("/account?notice=dispute");
}

export async function contactAction(form: FormData) {
  if (honeypot(form)) redirect("/contact?error=spam");
  if (!rateLimit(`contact:${await clientKey()}`, 5, 60 * 60 * 1000)) redirect("/contact?error=rate");
  const name = String(form.get("name") ?? "").trim();
  const email = normalizeEmail(String(form.get("email") ?? ""));
  const message = String(form.get("message") ?? "").trim();
  if (!checkText(name, 1, 80) || !isEmail(email) || !checkText(message, 10, 2000)) redirect("/contact?error=invalid");
  await readyDb();
  await sql("insert into contact_messages (id, name, email, message) values ($1,$2,$3,$4)", [
    crypto.randomUUID(),
    name,
    email,
    message,
  ]);
  redirect("/contact?notice=sent");
}

async function adminOnly() {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/login");
  return user;
}

export async function moderateAction(form: FormData) {
  const user = await adminOnly();
  const target = String(form.get("target") ?? "");
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (target === "report" && (status === "resolved" || status === "dismissed")) {
    await resolveReport(user, id, status);
  } else if (target === "dispute" && (status === "upheld" || status === "denied")) {
    await resolveDispute(user, id, status);
  } else if (status === "approved" || status === "rejected") {
    await setStatus(user, target, id, status);
  }
  redirect("/admin");
}

export async function decideDraft(form: FormData) {
  const user = await adminOnly();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (status !== "approved" && status !== "rejected") redirect("/admin/agents");
  await sql("update ai_drafts set status = $1 where id = $2 and status = 'draft'", [status, id]);
  await moderate(user, status, "ai_draft", id, "Draft stored only. No review was published.");
  redirect("/admin/agents");
}

export async function runAgentAction(form: FormData) {
  await adminOnly();
  const role = String(form.get("role") ?? "") as AgentRole;
  if (!AGENT_ROLES.includes(role)) redirect("/admin/agents");
  await readyDb();
  await runAgent(role);
  redirect("/admin/agents");
}

export async function runDueAction() {
  await adminOnly();
  await readyDb();
  await runDueAgents();
  redirect("/admin/agents");
}
