import { Shell } from "@/components/Shell";
import { loginAction } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import Link from "next/link";

export const metadata = { title: "Login", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const locale = await getLocale();
  const user = await currentUser();
  const { error } = await searchParams;
  return (
    <Shell locale={locale} user={user}>
      <h1>{t(locale, "login")}</h1>
      {error ? <p className="error">{error}</p> : null}
      <form className="stack" action={loginAction}>
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" required /></label>
        <button type="submit">{t(locale, "login")}</button>
      </form>
      <p><Link href="/register">{t(locale, "register")}</Link></p>
    </Shell>
  );
}
