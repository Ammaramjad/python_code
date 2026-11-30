import Link from "next/link";
import { categoryName, cityName, type Locale } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import type { ListingRow } from "@/lib/queries";

export function ListingCard({ item, locale }: { item: ListingRow; locale: Locale }) {
  const name = locale === "zh" ? item.name_zh : item.name_en;
  return (
    <article className="card">
      <Link href={`/listing/${item.slug}`}><strong>{name}</strong></Link>
      <p className="muted">
        {categoryName(item.category_slug, locale)} · {cityName(item.city_slug, locale)}
      </p>
      <p className="stars">{item.avg_rating ?? "–"} ({item.review_count})</p>
      {item.is_sample ? <span className="badge">{t(locale, "sample")}</span> : null}
    </article>
  );
}
