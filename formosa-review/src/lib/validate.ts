export const MAX_IMAGE_BYTES = 1_500_000;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
}

export function checkPassword(value: string) {
  return value.length >= 10 && value.length <= 200;
}

export function checkRating(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

export function checkText(value: string, min: number, max: number) {
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max;
}

export function linkCount(value: string) {
  return (value.match(/https?:\/\//gi) ?? []).length;
}

export function slugify(value: string) {
  const base = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return base || "listing";
}

export function safeHttpUrl(value: string) {
  if (!value.trim()) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function checkImage(mime: string, size: number) {
  return ALLOWED_MIME.has(mime) && size > 0 && size <= MAX_IMAGE_BYTES;
}

export function pageCount(total: number, perPage: number) {
  return Math.max(1, Math.ceil(total / perPage));
}

export function ratingDistribution(ratings: number[]) {
  const bins = [0, 0, 0, 0, 0];
  for (const rating of ratings) {
    if (rating >= 1 && rating <= 5) bins[rating - 1] += 1;
  }
  return bins;
}

export function averageRating(ratings: number[]) {
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((a, b) => a + b, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
}

export const PER_PAGE = 8;

/** Paid placement never changes a rating. This guard exists so call sites stay explicit. */
export function ratingAfterPaymentAttempt(current: number) {
  return current;
}
