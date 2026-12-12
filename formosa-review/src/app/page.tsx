import Link from "next/link";

export const dynamic = "force-dynamic";
import { Shell } from "@/components/Shell";
import { ListingCard } from "@/components/Cards";
import { currentUser } from "@/lib/auth";
import { CATEGORIES, CITIES } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { logView, recentReviews, searchListings } from "@/lib/queries";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const locale = await getLocale();
  const user = await currentUser();
  const { q } = await searchParams;
  await logView("/");
  const featured = await searchListings({ sort: "rating", page: 1 });
  const recent = await recentReviews();
  return (
    <Shell locale={locale} user={user}>
      <section className="hero">
        <p className="badge">{locale === "zh" ? "臺灣 22 縣市" : "22 Taiwan cities and counties"}</p>
        <h1>{t(locale, "tagline")}</h1>
        <form className="search" action="/search">
          <input name="q" defaultValue={q ?? ""} placeholder={t(locale, "searchPlaceholder")} aria-label={t(locale, "search")} />
          <button type="submit">{t(locale, "search")}</button>
        </form>
      </section>
      <section>
        <h2>{t(locale, "categories")}</h2>
        <div className="grid">
          {CATEGORIES.map((c) => (
            <Link key={c[0]} className="card" href={`/category/${c[0]}`}>
              {locale === "zh" ? c[2] : c[3]}
            </Link>
          ))}
        </div>
      </section>
      <section>
        <h2>{t(locale, "cities")}</h2>
        <div className="grid">
          {CITIES.map((c) => (
            <Link key={c[0]} className="card" href={`/cities/${c[0]}`}>
              {locale === "zh" ? c[1] : c[2]}
            </Link>
          ))}
        </div>
      </section>
      <section>
        <h2>{t(locale, "featured")}</h2>
        <div className="grid">
          {featured.rows.slice(0, 6).map((item) => (
            <ListingCard key={item.id} item={item} locale={locale} />
          ))}
        </div>
      </section>
      <section>
        <h2>{t(locale, "recent")}</h2>
        <div className="grid">
          {recent.map((review) => (
            <article key={review.id} className="card">
              <Link href={`/listing/${review.slug}`}>{locale === "zh" ? review.name_zh : review.name_en}</Link>
              <p className="stars">{"★".repeat(review.rating)}</p>
              <p>{review.body}</p>
              {review.is_sample ? <span className="badge">{t(locale, "sample")}</span> : null}
            </article>
          ))}
        </div>
      </section>
    </Shell>
  );
}
