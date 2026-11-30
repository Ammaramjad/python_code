import { redirect } from "next/navigation";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { moderateAction } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { adminCounts, readyDb } from "@/lib/queries";
import { sql } from "@/lib/db";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/login");
  const locale = await getLocale();
  await readyDb();
  const counts = await adminCounts();
  const queues = [
    ["listing", "select id, name_zh as label from listings where status = 'pending'"],
    ["review", "select id, title as label from reviews where status = 'pending'"],
    ["listing_photo", "select id, alt_text as label from listing_photos where status = 'pending'"],
    ["review_image", "select id, mime as label from review_images where status = 'pending'"],
    ["claim", "select id, evidence as label from owner_claims where status = 'pending'"],
    ["response", "select id, body as label from business_responses where status = 'pending'"],
  ] as const;
  const loaded = [];
  for (const [key, query] of queues) {
    loaded.push({ key, rows: await sql<{ id: string; label: string }>(query) });
  }
  const reports = await sql<{ id: string; reason: string }>("select id, reason from reports where status = 'open'");
  const disputes = await sql<{ id: string; statement: string }>("select id, statement from disputes where status = 'open'");
  const log = await sql<{ action: string; target_type: string; target_id: string; created_at: string }>(
    "select action, target_type, target_id, created_at from moderation_log order by created_at desc limit 30",
  );
  return (
    <Shell locale={locale} user={user}>
      <h1>{locale === "zh" ? "審核台" : "Moderation"}</h1>
      <p><Link href="/admin/agents">AI</Link> · <Link href="/admin/insights">Insights</Link></p>
      <ul>{Object.entries(counts).map(([k, n]) => <li key={k}>{k}: {n}</li>)}</ul>
      {loaded.map((queue) => (
        <section key={queue.key}>
          <h2>{queue.key}</h2>
          {queue.rows.map((row) => (
            <form key={row.id} action={moderateAction} className="card">
              <input type="hidden" name="target" value={queue.key} />
              <input type="hidden" name="id" value={row.id} />
              <p>{row.label}</p>
              <button name="status" value="approved" type="submit">Approve</button>
              <button name="status" value="rejected" type="submit">Reject</button>
            </form>
          ))}
        </section>
      ))}
      <section>
        <h2>Reports</h2>
        {reports.map((row) => (
          <form key={row.id} action={moderateAction} className="card">
            <input type="hidden" name="target" value="report" />
            <input type="hidden" name="id" value={row.id} />
            <p>{row.reason}</p>
            <button name="status" value="resolved" type="submit">Resolve</button>
            <button name="status" value="dismissed" type="submit">Dismiss</button>
          </form>
        ))}
      </section>
      <section>
        <h2>Disputes</h2>
        {disputes.map((row) => (
          <form key={row.id} action={moderateAction} className="card">
            <input type="hidden" name="target" value="dispute" />
            <input type="hidden" name="id" value={row.id} />
            <p>{row.statement}</p>
            <button name="status" value="upheld" type="submit">Uphold</button>
            <button name="status" value="denied" type="submit">Deny</button>
          </form>
        ))}
      </section>
      <h2>{locale === "zh" ? "審核紀錄" : "Moderation log"}</h2>
      <table>
        <tbody>
          {log.map((row) => (
            <tr key={String(row.created_at) + row.target_id}><td>{new Date(row.created_at).toISOString()}</td><td>{row.action}</td><td>{row.target_type}</td><td>{row.target_id}</td></tr>
          ))}
        </tbody>
      </table>
    </Shell>
  );
}
