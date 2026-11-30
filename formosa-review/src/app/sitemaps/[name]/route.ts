import { CITIES, CATEGORIES, KINDS } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { readyDb } from "@/lib/queries";

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const base = process.env.SITE_URL || "http://localhost:3000";
  const urls: string[] = [];
  if (name === "pages.xml") {
    urls.push("/", "/search", "/contact", "/legal/privacy", "/legal/terms", "/legal/guidelines", "/legal/sponsorship");
    for (const kind of KINDS) urls.push(`/directory/${kind}`);
    for (const city of CITIES) urls.push(`/cities/${city[0]}`);
    for (const category of CATEGORIES) urls.push(`/category/${category[0]}`);
  } else if (name === "listings.xml") {
    await readyDb();
    const rows = await sql<{ slug: string }>(
      "select slug from listings where status = 'approved' and is_sample = false",
    );
    for (const row of rows) urls.push(`/listing/${row.slug}`);
  } else {
    return new Response("Not found", { status: 404 });
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `  <url><loc>${base}${path}</loc></url>`).join("\n")}
</urlset>`;
  return new Response(body, { headers: { "content-type": "application/xml" } });
}
