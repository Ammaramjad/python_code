import Link from "next/link";
import { ListingCard } from "./Cards";
import { CATEGORIES, CITIES, type Kind, type Locale } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import type { ListingRow } from "@/lib/queries";
import { pageCount, PER_PAGE } from "@/lib/validate";

export function DirectoryView({
  locale,
  kind,
  rows,
  total,
  page,
  query,
}: {
  locale: Locale;
  kind?: Kind | "all";
  rows: ListingRow[];
  total: number;
  page: number;
  query: Record<string, string | undefined>;
}) {
  const pages = pageCount(total, PER_PAGE);
  const base = kind && kind !== "all" ? `/directory/${kind}` : "/search";
  const cats = CATEGORIES.filter((c) => !kind || kind === "all" || c[1] === kind);
  function href(next: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    const merged = { ...query, ...next };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    const s = params.toString();
    return s ? `${base}?${s}` : base;
  }
  return (
    <>
      <form className="filters" action={base}>
        {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
        <label>
          {t(locale, "filterCity")}
          <select name="city" defaultValue={query.city ?? ""}>
            <option value="">{t(locale, "all")}</option>
            {CITIES.map((c) => (
              <option key={c[0]} value={c[0]}>{locale === "zh" ? c[1] : c[2]}</option>
            ))}
          </select>
        </label>
        <label>
          {t(locale, "filterCategory")}
          <select name="category" defaultValue={query.category ?? ""}>
            <option value="">{t(locale, "all")}</option>
            {cats.map((c) => (
              <option key={c[0]} value={c[0]}>{locale === "zh" ? c[2] : c[3]}</option>
            ))}
          </select>
        </label>
        <label>
          {t(locale, "sort")}
          <select name="sort" defaultValue={query.sort ?? "rating"}>
            <option value="rating">{t(locale, "rating")}</option>
            <option value="new">{locale === "zh" ? "最新" : "Newest"}</option>
            <option value="name">{locale === "zh" ? "名稱" : "Name"}</option>
          </select>
        </label>
        <button type="submit">{t(locale, "search")}</button>
      </form>
      {rows.length === 0 ? <p>{t(locale, "noResults")}</p> : null}
      <div className="grid">
        {rows.map((item) => <ListingCard key={item.id} item={item} locale={locale} />)}
      </div>
      <p className="filters">
        {Array.from({ length: pages }, (_, i) => (
          <Link key={i} href={href({ page: String(i + 1) })}>{i + 1}</Link>
        ))}
      </p>
    </>
  );
}
