import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { claimListing, openDispute, reportTarget, respondToReview } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { categoryName, cityName } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { approvedRatings, getListing, logView, photosFor, responsesFor, reviewsFor } from "@/lib/queries";
import { ratingDistribution } from "@/lib/validate";
import Link from "next/link";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const listing = await getListing((await params).slug);
  if (!listing) return { title: "Listing" };
  const name = listing.name_zh;
  return {
    title: name,
    description: listing.summary_zh,
    alternates: { canonical: `/listing/${listing.slug}` },
    robots: listing.status === "approved" ? undefined : { index: false, follow: false },
  };
}

export default async function ListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const { slug } = await params;
  const notice = await searchParams;
  const listing = await getListing(slug);
  if (!listing || (listing.status !== "approved" && listing.status !== "pending")) notFound();
  const locale = await getLocale();
  const user = await currentUser();
  await logView(`/listing/${slug}`);
  const ratings = await approvedRatings(listing.id);
  const bins = ratingDistribution(ratings);
  const reviews = await reviewsFor(listing.id, user?.id);
  const responseMap = new Map<string, { id: string; body: string; status: string }[]>();
  for (const review of reviews) responseMap.set(review.id, await responsesFor(review.id));
  const photos = await photosFor(listing.id);
  const name = locale === "zh" ? listing.name_zh : listing.name_en;
  const summary = locale === "zh" ? listing.summary_zh : listing.summary_en;
  const max = Math.max(1, ...bins);
  const jsonLd = listing.status === "approved" && !listing.is_sample ? {
    "@context": "https://schema.org",
    "@type": listing.kind === "product" ? "Product" : "LocalBusiness",
    name: listing.name_en,
    description: listing.summary_en,
    address: listing.address,
  } : null;
  return (
    <Shell locale={locale} user={user}>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <p className="muted">{categoryName(listing.category_slug, locale)} · {cityName(listing.city_slug, locale)}</p>
      <h1>{name}</h1>
      {listing.is_sample ? <p className="badge">{t(locale, "sample")}</p> : null}
      {listing.status === "pending" ? <p className="notice">{t(locale, "pending")}</p> : null}
      {notice.notice === "pending" ? <p className="notice">{t(locale, "pending")}</p> : null}
      <p>{summary}</p>
      <p>{listing.address}</p>
      {listing.website ? <p><a href={listing.website}>{listing.website}</a></p> : null}
      <h2>{t(locale, "distribution")}</h2>
      {bins.map((count, index) => (
        <div key={index}>
          {index + 1} <div className="bar-dist"><span style={{ width: `${(count / max) * 100}%` }} /></div> {count}
        </div>
      ))}
      <p><Link className="btn" href={`/listing/${slug}/review`}>{t(locale, "writeReview")}</Link></p>
      <h2>{t(locale, "photos")}</h2>
      {photos.length === 0 ? <p className="muted">{locale === "zh" ? "尚無已授權照片。" : "No approved photos yet."}</p> : photos.map((p) => (
        <figure key={p.id}>
          <img src={`/api/media/${p.id}?kind=listing`} alt={p.alt_text || name} width={320} />
          {p.is_sample ? <figcaption className="badge">{t(locale, "sample")}</figcaption> : null}
        </figure>
      ))}
      <h2>{locale === "zh" ? "點評" : "Reviews"}</h2>
      {reviews.map((review) => {
        const responses = responseMap.get(review.id) ?? [];
        return (
          <article key={review.id} className="card">
            <strong>{review.title}</strong>
            <p className="stars">{"★".repeat(Number(review.rating))}</p>
            <p>{review.body}</p>
            <p className="muted">{review.author}</p>
            {review.is_sample ? <span className="badge">{t(locale, "sample")}</span> : null}
            {review.status !== "approved" ? <span className="badge">{t(locale, "pending")}</span> : null}
            {responses.map((r) => <p key={r.id}>{t(locale, "response")}: {r.body}</p>)}
            {user?.id === listing.owner_user_id ? (
              <form className="stack" action={respondToReview}>
                <input type="hidden" name="review_id" value={review.id} />
                <textarea name="body" required minLength={10} />
                <button type="submit">{t(locale, "response")}</button>
              </form>
            ) : null}
            {user ? (
              <form className="stack" action={openDispute}>
                <input type="hidden" name="review_id" value={review.id} />
                <textarea name="statement" placeholder={t(locale, "dispute")} required minLength={20} />
                <button type="submit">{t(locale, "dispute")}</button>
              </form>
            ) : null}
          </article>
        );
      })}
      <h2>{t(locale, "claim")}</h2>
      {user ? (
        <form className="stack" action={claimListing}>
          <input type="hidden" name="slug" value={slug} />
          <textarea name="evidence" required minLength={20} placeholder={locale === "zh" ? "說明你與這個名單的關係" : "Describe your relationship to this listing"} />
          <button type="submit">{t(locale, "claim")}</button>
        </form>
      ) : <Link href="/login">{t(locale, "login")}</Link>}
      <h2>{t(locale, "report")}</h2>
      {user ? (
        <form className="stack" action={reportTarget}>
          <input type="hidden" name="target_type" value="listing" />
          <input type="hidden" name="target_id" value={listing.id} />
          <textarea name="reason" required minLength={10} />
          <button type="submit">{t(locale, "report")}</button>
        </form>
      ) : null}
    </Shell>
  );
}
