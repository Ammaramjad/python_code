import { cookies } from "next/headers";
import type { Locale } from "./catalog";

export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  return jar.get("locale")?.value === "en" ? "en" : "zh";
}
