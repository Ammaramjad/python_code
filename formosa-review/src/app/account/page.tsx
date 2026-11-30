import { Shell } from "@/components/Shell";
import { createListing, editReview } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { CATEGORIES, CITIES } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { sql } from "@/lib/db";
import { readyDb } from "@/lib/queries";
import { redirect } from "next/navigation";

export const metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const locale = await getLocale();
  const { notice, error } = await searchParams;
  await readyDb();
  const mine = await sql<{ id: string; title: string; status: string; rating: number; body: string }>(
    "select id, title, status, rating, body from reviews where user_id = $1 order by created_at desc",
    [user.id],
  );
  const edits = await sql<{ review_id: string; edited_at: string }>(
    `select e.review_id, e.edited_at from review_edits e
     join reviews r on r.id = e.review_id where r.user_id = $1 order by e.edited_at desc limit 20`,
    [user.id],
  );
  return (
    <Shell locale={locale} user={user}>
      <h1>{t(locale, "account")}</h1>
      <p>{user.name} · {user.role}</p>
      {notice ? <p className="notice">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}
      <h2>{locale === "zh" ? "我的點評" : "My reviews"}</h2>
      {mine.map((review) => (
        <form key={review.id} className="stack card" action={editReview}>
          <input type="hidden" name="id" value={review.id} />
          <span className="badge">{review.status === "pending" ? t(locale, "pending") : review.status}</span>
          <input name="title" defaultValue={review.title} required minLength={4} />
          <input name="rating" type="number" min={1} max={5} defaultValue={review.rating} />
          <textarea name="body" defaultValue={review.body} required minLength={30} />
          <button type="submit">{locale === "zh" ? "送出修改（重新審核）" : "Submit edit (returns to pending)"}</button>
        </form>
      ))}
      <h3>{locale === "zh" ? "修改紀錄" : "Edit history"}</h3>
      <ul>{edits.map((e) => <li key={e.review_id + e.edited_at}>{e.edited_at}</li>)}</ul>
      <h2>{locale === "zh" ? "提案新名單" : "Propose a listing"}</h2>
      <form className="stack" action={createListing}>
        <select name="kind" defaultValue="business">
          <option value="business">{t(locale, "businesses")}</option>
          <option value="service">{t(locale, "services")}</option>
          <option value="product">{t(locale, "products")}</option>
        </select>
        <input name="name_zh" required minLength={2} placeholder="中文名稱" />
        <input name="name_en" placeholder="English name" />
        <select name="city">{CITIES.map((c) => <option key={c[0]} value={c[0]}>{c[1]}</option>)}</select>
        <select name="category">{CATEGORIES.map((c) => <option key={c[0]} value={c[0]}>{c[2]}</option>)}</select>
        <textarea name="summary_zh" required minLength={10} placeholder="中文簡介" />
        <textarea name="summary_en" placeholder="English summary" />
        <input name="address" placeholder="地址" />
        <input name="phone" placeholder="電話" />
        <input name="website" placeholder="https://" />
        <button type="submit">{locale === "zh" ? "送審" : "Submit for review"}</button>
      </form>
    </Shell>
  );
}
