import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { decideDraft, runAgentAction, runDueAction } from "@/app/actions";
import { AGENT_META, AGENT_ROLES } from "@/lib/agents";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { readyDb } from "@/lib/queries";
import { sql } from "@/lib/db";

export const metadata = { title: "Agents", robots: { index: false, follow: false } };

export default async function AgentsPage() {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/login");
  const locale = await getLocale();
  await readyDb();
  const tasks = await sql<{ id: string; role: string; title: string; status: string }>(
    "select id, role, title, status from ai_tasks order by created_at desc limit 40",
  );
  const runs = await sql<{ role: string; summary: string; cost_units: number; created_at: string }>(
    "select role, summary, cost_units, created_at from ai_runs order by created_at desc limit 40",
  );
  const drafts = await sql<{ id: string; role: string; title: string; body: string; status: string }>(
    "select id, role, title, body, status from ai_drafts order by created_at desc limit 20",
  );
  const schedules = await sql<{ role: string; interval_hours: number; enabled: boolean; next_run_at: string }>(
    "select role, interval_hours, enabled, next_run_at from ai_schedules order by role",
  );
  return (
    <Shell locale={locale} user={user}>
      <h1>{locale === "zh" ? "AI 角色" : "AI roles"}</h1>
      <p className="muted">
        {locale === "zh"
          ? "這些角色只根據站內資料撰寫建議。它們不會發表點評、不會抓取禁止來源，變更需管理員核准。排程要有 CRON_SECRET 並由外部排程呼叫 /api/agents/tick 才會自動執行；此頁的按鈕是手動驗證。"
          : "These roles draft from first-party data only. They do not publish reviews, scrape prohibited sources, or apply changes without admin approval. Automatic runs need CRON_SECRET and an external caller of /api/agents/tick. Buttons here are manual."}
      </p>
      <form action={runDueAction}><button type="submit">{locale === "zh" ? "執行已到期工作" : "Run due jobs"}</button></form>
      {AGENT_ROLES.map((role) => (
        <article key={role} className="card">
          <h2>{locale === "zh" ? AGENT_META[role].zh : AGENT_META[role].en}</h2>
          <p>{AGENT_META[role].task}</p>
          <p className="muted">Daily cost limit: {AGENT_META[role].dailyLimit}. Interval: {AGENT_META[role].intervalHours}h</p>
          <form action={runAgentAction}>
            <input type="hidden" name="role" value={role} />
            <button type="submit">{locale === "zh" ? "執行一次" : "Run once"}</button>
          </form>
        </article>
      ))}
      <h2>Schedules</h2>
      <ul>{schedules.map((s) => <li key={s.role}>{s.role} · next {new Date(s.next_run_at).toISOString()} · {s.enabled ? "on" : "off"}</li>)}</ul>
      <h2>Queue</h2>
      <ul>{tasks.map((task) => <li key={task.id}>{task.role}: {task.status} — {task.title}</li>)}</ul>
      <h2>Drafts</h2>
      {drafts.map((draft) => (
        <form key={draft.id} className="card" action={decideDraft}>
          <input type="hidden" name="id" value={draft.id} />
          <strong>{draft.role}</strong>
          <p>{draft.body}</p>
          <span className="badge">{draft.status}</span>
          {draft.status === "draft" ? (
            <>
              <button name="status" value="approved" type="submit">Approve note</button>
              <button name="status" value="rejected" type="submit">Reject</button>
            </>
          ) : null}
        </form>
      ))}
      <h2>Logs</h2>
      <ul>{runs.map((run) => <li key={String(run.created_at) + run.role}>{new Date(run.created_at).toISOString()} · {run.role} · cost {run.cost_units} · {run.summary}</li>)}</ul>
    </Shell>
  );
}
