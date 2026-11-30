import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { submitReview } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { getListing } from "@/lib/queries";

export default async function ReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const listing = await getListing(slug);
  if (!listing || listing.status !== "approved") notFound();
  const user = await currentUser();
  if (!user) redirect(`/login`);
  const locale = await getLocale();
  return (
    <Shell locale={locale} user={user}>
      <h1>{t(locale, "writeReview")}</h1>
      <p>{locale === "zh" ? listing.name_zh : listing.name_en}</p>
      <form className="stack" action={submitReview}>
        <input className="honeypot" name="company_website" tabIndex={-1} autoComplete="off" />
        <input type="hidden" name="slug" value={slug} />
        <label>{t(locale, "rating")}
          <select name="rating" defaultValue="5">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label>{locale === "zh" ? "標題" : "Title"}<input name="title" required minLength={4} maxLength={120} /></label>
        <label>{locale === "zh" ? "親身經驗" : "Firsthand experience"}
          <textarea name="body" required minLength={30} maxLength={4000} />
        </label>
        <label>{locale === "zh" ? "圖片（選填，最多 3 張）" : "Images (optional, up to 3)"}
          <input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple />
        </label>
        <button type="submit">{t(locale, "writeReview")}</button>
      </form>
    </Shell>
  );
}
