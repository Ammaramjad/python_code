import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
import { Shell } from "@/components/Shell";
import { DirectoryView } from "@/components/Directory";
import { currentUser } from "@/lib/auth";
import { CATEGORIES, categoryName } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { searchListings } from "@/lib/queries";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c[0] }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: categoryName(slug, "zh"), alternates: { canonical: `/category/${slug}` } };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  if (!CATEGORIES.some((c) => c[0] === slug)) notFound();
  const query = await searchParams;
  const locale = await getLocale();
  const user = await currentUser();
  const result = await searchListings({ category: slug, city: query.city, sort: query.sort, page: Number(query.page || 1) });
  return (
    <Shell locale={locale} user={user}>
      <h1>{categoryName(slug, locale)}</h1>
      <DirectoryView locale={locale} kind="all" rows={result.rows} total={result.total} page={result.page} query={{ ...query, category: slug }} />
    </Shell>
  );
}
