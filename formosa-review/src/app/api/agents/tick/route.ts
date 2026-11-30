import { timingSafeEqual } from "node:crypto";
import { readyDb } from "@/lib/queries";
import { runDueAgents } from "@/lib/moderate";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const provided = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || provided.length !== secret.length || !timingSafeEqual(Buffer.from(provided), Buffer.from(secret))) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  await readyDb();
  const results = await runDueAgents();
  return Response.json({ ok: true, ran: results.length, results });
}
