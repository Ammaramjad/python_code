export async function GET() {
  const base = process.env.SITE_URL || "http://localhost:3000";
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${base}/sitemaps/pages.xml</loc></sitemap>
  <sitemap><loc>${base}/sitemaps/listings.xml</loc></sitemap>
</sitemapindex>`;
  return new Response(body, { headers: { "content-type": "application/xml" } });
}
