import { Shell } from "@/components/Shell";
import { DirectoryView } from "@/components/Directory";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { searchListings } from "@/lib/queries";

export const metadata = { title: "Search", alternates: { canonical: "/search" } };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const locale = await getLocale();
  const user = await currentUser();
  const result = await searchListings({
    q: query.q,
    kind: query.kind,
    city: query.city,
    category: query.category,
    sort: query.sort,
    page: Number(query.page || 1),
  });
  return (
    <Shell locale={locale} user={user}>
      <h1>{t(locale, "search")}</h1>
      <DirectoryView locale={locale} kind="all" rows={result.rows} total={result.total} page={result.page} query={query} />
    </Shell>
  );
}
