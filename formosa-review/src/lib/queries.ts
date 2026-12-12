import { sql } from "./db";
import { PER_PAGE } from "./validate";
import { ensureCatalog, seedSamplesIfEmpty } from "./sample";

let ready: Promise<void> | undefined;

export function readyDb() {
  ready ??= seedSamplesIfEmpty().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function logView(path: string) {
  await readyDb();
  await sql("insert into page_views (id, path) values ($1, $2)", [crypto.randomUUID(), path.slice(0, 300)]);
}

export type ListingRow = {
  id: string;
  kind: string;
  slug: string;
  name_zh: string;
  name_en: string;
  city_slug: string;
  category_slug: string;
  summary_zh: string;
  summary_en: string;
  address: string;
  phone: string;
  website: string;
  status: string;
  is_sample: boolean;
  owner_user_id: string | null;
  avg_rating: string | null;
  review_count: string;
};

const listingSelect = `
  select l.*,
    (select round(avg(r.rating)::numeric, 1)::text from reviews r where r.listing_id = l.id and r.status = 'approved') as avg_rating,
    (select count(*)::text from reviews r where r.listing_id = l.id and r.status = 'approved') as review_count
  from listings l
`;

export async function searchListings(input: {
  q?: string;
  kind?: string;
  city?: string;
  category?: string;
  sort?: string;
  page?: number;
  status?: string;
}) {
  await readyDb();
  const where: string[] = ["l.status = $1"];
  const params: unknown[] = [input.status ?? "approved"];
  if (input.kind) {
    params.push(input.kind);
    where.push(`l.kind = $${params.length}`);
  }
  if (input.city) {
    params.push(input.city);
    where.push(`l.city_slug = $${params.length}`);
  }
  if (input.category) {
    params.push(input.category);
    where.push(`l.category_slug = $${params.length}`);
  }
  if (input.q) {
    params.push(`%${input.q.slice(0, 80)}%`);
    where.push(
      `(l.name_zh ilike $${params.length} or l.name_en ilike $${params.length} or l.summary_zh ilike $${params.length} or l.summary_en ilike $${params.length})`,
    );
  }
  const order =
    input.sort === "new"
      ? "l.created_at desc"
      : input.sort === "name"
        ? "l.name_en asc"
        : "avg_rating desc nulls last, review_count desc";
  const page = Math.max(1, input.page ?? 1);
  const count = await sql<{ n: string }>(
    `select count(*)::text as n from listings l where ${where.join(" and ")}`,
    params,
  );
  params.push(PER_PAGE, (page - 1) * PER_PAGE);
  const rows = await sql<ListingRow>(
    `${listingSelect} where ${where.join(" and ")} order by ${order} limit $${params.length - 1} offset $${params.length}`,
    params,
  );
  return { rows, total: Number(count[0]?.n ?? 0), page };
}

export async function getListing(slug: string) {
  await readyDb();
  const rows = await sql<ListingRow>(`${listingSelect} where l.slug = $1`, [slug]);
  return rows[0] ?? null;
}

export async function approvedRatings(listingId: string) {
  await readyDb();
  const rows = await sql<{ rating: number }>(
    "select rating from reviews where listing_id = $1 and status = 'approved'",
    [listingId],
  );
  return rows.map((r) => Number(r.rating));
}

export type ReviewRow = {
  id: string;
  rating: number;
  title: string;
  body: string;
  status: string;
  is_sample: boolean;
  created_at: string;
  author: string;
  user_id: string;
};

export async function reviewsFor(listingId: string, includePendingFor?: string) {
  await readyDb();
  return sql<ReviewRow>(
    `select r.id, r.rating, r.title, r.body, r.status, r.is_sample, r.created_at, r.user_id, u.name as author
     from reviews r join users u on u.id = r.user_id
     where r.listing_id = $1 and (r.status = 'approved' or r.user_id = $2)
     order by r.created_at desc`,
    [listingId, includePendingFor ?? "00000000-0000-0000-0000-000000000000"],
  );
}

export async function recentReviews() {
  await readyDb();
  return sql<ReviewRow & { slug: string; name_zh: string; name_en: string }>(
    `select r.id, r.rating, r.title, r.body, r.status, r.is_sample, r.created_at, r.user_id, u.name as author,
            l.slug, l.name_zh, l.name_en
     from reviews r
     join users u on u.id = r.user_id
     join listings l on l.id = r.listing_id
     where r.status = 'approved'
     order by r.created_at desc limit 6`,
  );
}

export async function photosFor(listingId: string) {
  await readyDb();
  return sql<{ id: string; alt_text: string; is_sample: boolean }>(
    "select id, alt_text, is_sample from listing_photos where listing_id = $1 and status = 'approved'",
    [listingId],
  );
}

export async function responsesFor(reviewId: string) {
  return sql<{ id: string; body: string; status: string }>(
    "select id, body, status from business_responses where review_id = $1 and status = 'approved'",
    [reviewId],
  );
}

export async function adminCounts() {
  await readyDb();
  const tables = ["listings", "reviews", "listing_photos", "review_images", "owner_claims", "reports", "disputes", "business_responses"] as const;
  const out: Record<string, number> = {};
  for (const table of tables) {
    const status = table === "reports" || table === "disputes" ? "open" : "pending";
    const rows = await sql<{ n: string }>(`select count(*)::text as n from ${table} where status = $1`, [status]);
    out[table] = Number(rows[0]?.n ?? 0);
  }
  return out;
}

export { ensureCatalog };
