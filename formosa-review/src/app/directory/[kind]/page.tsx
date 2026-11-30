import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
import { Shell } from "@/components/Shell";
import { DirectoryView } from "@/components/Directory";
import { currentUser } from "@/lib/auth";
import { KINDS, type Kind } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { logView, searchListings } from "@/lib/queries";

export function generateStaticParams() {
  return KINDS.map((kind) => ({ kind }));
}

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  return { title: kind, alternates: { canonical: `/directory/${kind}` } };
}

export default async function DirectoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { kind } = await params;
  if (!KINDS.includes(kind as Kind)) notFound();
  const query = await searchParams;
  const locale = await getLocale();
  const user = await currentUser();
  await logView(`/directory/${kind}`);
  const result = await searchListings({
    kind,
    q: query.q,
    city: query.city,
    category: query.category,
    sort: query.sort,
    page: Number(query.page || 1),
  });
  const label = kind === "business" ? "businesses" : kind === "service" ? "services" : "products";
  return (
    <Shell locale={locale} user={user}>
      <h1>{t(locale, label)}</h1>
      <DirectoryView locale={locale} kind={kind as Kind} rows={result.rows} total={result.total} page={result.page} query={query} />
    </Shell>
  );
}
