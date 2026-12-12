import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { readyDb } from "@/lib/queries";
import { sql } from "@/lib/db";

export const metadata = { title: "Insights", robots: { index: false, follow: false } };

export default async function InsightsPage() {
  const user = await currentUser();
  if (!user || user.role !== "admin") redirect("/login");
  const locale = await getLocale();
  await readyDb();
  const views = await sql<{ path: string; n: string }>(
    "select path, count(*)::text as n from page_views group by path order by count(*) desc limit 20",
  );
  const ga = Boolean(process.env.GA_MEASUREMENT_ID?.trim());
  const gsc = Boolean(process.env.SEARCH_CONSOLE_SITE_URL?.trim() && process.env.ANALYTICS_PROPERTY_ID?.trim());
  return (
    <Shell locale={locale} user={user}>
      <h1>{locale === "zh" ? "搜尋與流量" : "Search and traffic"}</h1>
      <p>{ga ? (locale === "zh" ? "已設定 Analytics 評估 ID，前台會載入 gtag。" : "Analytics measurement ID is set; public pages load gtag.") : (locale === "zh" ? "尚未設定 GA_MEASUREMENT_ID。以下是站內頁面瀏覽，不是 Google 資料。" : "GA_MEASUREMENT_ID is not set. The table is first-party page views, not Google data.")}</p>
      <p>{gsc ? (locale === "zh" ? "已設定 Search Console 站台與資源 ID。這版只顯示設定狀態，不代打外部 API。" : "Search Console site and property id are set. This build shows configuration status and does not call the external API.") : (locale === "zh" ? "尚未設定 SEARCH_CONSOLE_SITE_URL 與 ANALYTICS_PROPERTY_ID，因此沒有 Search Console 指標。" : "SEARCH_CONSOLE_SITE_URL and ANALYTICS_PROPERTY_ID are unset, so there are no Search Console metrics.")}</p>
      <table>
        <tbody>
          {views.map((row) => <tr key={row.path}><td>{row.path}</td><td>{row.n}</td></tr>)}
        </tbody>
      </table>
    </Shell>
  );
}
