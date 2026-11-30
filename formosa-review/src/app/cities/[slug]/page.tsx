import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
import { Shell } from "@/components/Shell";
import { DirectoryView } from "@/components/Directory";
import { currentUser } from "@/lib/auth";
import { CITIES, cityName } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { searchListings } from "@/lib/queries";

export function generateStaticParams() {
  return CITIES.map((c) => ({ slug: c[0] }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: cityName(slug, "zh"), alternates: { canonical: `/cities/${slug}` } };
}

export default async function CityPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  if (!CITIES.some((c) => c[0] === slug)) notFound();
  const query = await searchParams;
  const locale = await getLocale();
  const user = await currentUser();
  const result = await searchListings({ city: slug, category: query.category, sort: query.sort, page: Number(query.page || 1) });
  return (
    <Shell locale={locale} user={user}>
      <h1>{cityName(slug, locale)}</h1>
      <DirectoryView locale={locale} kind="all" rows={result.rows} total={result.total} page={result.page} query={{ ...query, city: slug }} />
    </Shell>
  );
}
