import { Shell } from "@/components/Shell";
import { registerAction } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const metadata = { title: "Register", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const locale = await getLocale();
  const user = await currentUser();
  const { error } = await searchParams;
  return (
    <Shell locale={locale} user={user}>
      <h1>{t(locale, "register")}</h1>
      {error ? <p className="error">{error}</p> : null}
      <form className="stack" action={registerAction}>
        <input className="honeypot" name="company_website" tabIndex={-1} autoComplete="off" />
        <label>{locale === "zh" ? "名稱" : "Name"}<input name="name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" minLength={10} required /></label>
        <button type="submit">{t(locale, "register")}</button>
      </form>
    </Shell>
  );
}
