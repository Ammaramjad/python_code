import { sql } from "@/lib/db";
import { readyDb } from "@/lib/queries";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Bad id", { status: 400 });
  const kind = new URL(req.url).searchParams.get("kind");
  await readyDb();
  const table = kind === "review" ? "review_images" : "listing_photos";
  const rows = await sql<{ mime: string; bytes: Uint8Array | Buffer | string }>(
    `select mime, bytes from ${table} where id = $1 and status = 'approved'`,
    [id],
  );
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  const bytes = typeof row.bytes === "string" ? Buffer.from(row.bytes.replace(/^\\x/, ""), "hex") : Buffer.from(row.bytes);
  return new Response(bytes, { headers: { "content-type": row.mime, "cache-control": "public, max-age=3600" } });
}
