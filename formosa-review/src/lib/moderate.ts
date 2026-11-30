import { sql } from "./db";
import { AGENT_META, agentDraftIsAllowed, agentMayRun, nextRun, type AgentRole } from "./agents";
import type { SessionUser } from "./auth";

export async function moderate(
  actor: SessionUser,
  action: string,
  targetType: string,
  targetId: string,
  note: string,
) {
  await sql(
    `insert into moderation_log (id, actor_id, action, target_type, target_id, note)
     values ($1, $2, $3, $4, $5, $6)`,
    [crypto.randomUUID(), actor.id, action, targetType, targetId, note.slice(0, 500)],
  );
}

const STATUS_TABLES: Record<string, string> = {
  listing: "listings",
  review: "reviews",
  listing_photo: "listing_photos",
  review_image: "review_images",
  claim: "owner_claims",
  response: "business_responses",
};

export async function setStatus(
  actor: SessionUser,
  targetType: string,
  id: string,
  status: string,
) {
  const table = STATUS_TABLES[targetType];
  if (!table) throw new Error("unknown target");
  if (!["pending", "approved", "rejected"].includes(status)) throw new Error("bad status");
  await sql(`update ${table} set status = $1 where id = $2`, [status, id]);
  if (targetType === "claim" && status === "approved") {
    const rows = await sql<{ listing_id: string; user_id: string }>(
      "select listing_id, user_id from owner_claims where id = $1",
      [id],
    );
    const claim = rows[0];
    if (claim) {
      await sql("update listings set owner_user_id = $1 where id = $2", [claim.user_id, claim.listing_id]);
      await sql("update users set role = 'owner' where id = $1 and role = 'reviewer'", [claim.user_id]);
    }
  }
  await moderate(actor, status, targetType, id, "");
}

export async function resolveReport(actor: SessionUser, id: string, status: "resolved" | "dismissed") {
  await sql("update reports set status = $1 where id = $2", [status, id]);
  await moderate(actor, status, "report", id, "");
}

export async function resolveDispute(actor: SessionUser, id: string, status: "upheld" | "denied") {
  await sql("update disputes set status = $1 where id = $2", [status, id]);
  if (status === "upheld") {
    const rows = await sql<{ review_id: string }>("select review_id from disputes where id = $1", [id]);
    if (rows[0]) await sql("update reviews set status = 'rejected' where id = $1", [rows[0].review_id]);
  }
  await moderate(actor, status, "dispute", id, "");
}

export async function runAgent(role: AgentRole) {
  const spent = await sql<{ n: string }>(
    `select coalesce(sum(cost_units), 0)::text as n from ai_runs
     where role = $1 and created_at > now() - interval '1 day'`,
    [role],
  );
  const used = Number(spent[0]?.n ?? 0);
  if (!agentMayRun(used, role)) {
    return { ok: false as const, reason: "cost limit" };
  }
  const tasks = await sql<{ id: string; title: string; detail: string }>(
    `select id, title, detail from ai_tasks where role = $1 and status = 'queued' order by created_at limit 1`,
    [role],
  );
  let task = tasks[0];
  if (!task) {
    const id = crypto.randomUUID();
    const title = AGENT_META[role].task;
    await sql(
      "insert into ai_tasks (id, role, title, detail, status) values ($1, $2, $3, $4, 'queued')",
      [id, role, title, "Scheduled research draft. Admin approval required before any change."],
    );
    task = { id, title, detail: "scheduled" };
  }
  await sql("update ai_tasks set status = 'running' where id = $1", [task.id]);
  const counts = await sql<{ kind: string; n: string }>(
    "select kind, count(*)::text as n from listings where status = 'approved' group by kind",
  );
  const views = await sql<{ n: string }>(
    "select count(*)::text as n from page_views where created_at > now() - interval '7 day'",
  );
  const body = [
    `Role ${role} prepared a draft from first-party records only.`,
    `Approved listings: ${counts.map((c) => `${c.kind}=${c.n}`).join(", ") || "none"}.`,
    `Page views in 7 days: ${views[0]?.n ?? "0"}.`,
    "This draft does not publish a review and does not change live data.",
  ].join(" ");
  if (!agentDraftIsAllowed(body)) {
    await sql("update ai_tasks set status = 'rejected' where id = $1", [task.id]);
    return { ok: false as const, reason: "draft blocked" };
  }
  const cost = 1;
  await sql(
    "insert into ai_runs (id, role, task_id, summary, cost_units) values ($1, $2, $3, $4, $5)",
    [crypto.randomUUID(), role, task.id, body.slice(0, 400), cost],
  );
  await sql(
    "insert into ai_drafts (id, role, task_id, title, body, status) values ($1, $2, $3, $4, $5, 'draft')",
    [crypto.randomUUID(), role, task.id, task.title.slice(0, 180), body, ],
  );
  await sql("update ai_tasks set status = 'draft' where id = $1", [task.id]);
  const schedule = await sql<{ interval_hours: number }>(
    "select interval_hours from ai_schedules where role = $1",
    [role],
  );
  await sql("update ai_schedules set next_run_at = $2 where role = $1", [
    role,
    nextRun(new Date(), schedule[0]?.interval_hours ?? 24).toISOString(),
  ]);
  return { ok: true as const, summary: body };
}

export async function runDueAgents() {
  const due = await sql<{ role: AgentRole }>(
    "select role from ai_schedules where enabled = true and next_run_at <= now()",
  );
  const results = [];
  for (const row of due) results.push({ role: row.role, ...(await runAgent(row.role)) });
  return results;
}
