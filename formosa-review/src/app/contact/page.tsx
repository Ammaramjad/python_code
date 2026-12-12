import { Shell } from "@/components/Shell";
import { contactAction } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const locale = await getLocale();
  const user = await currentUser();
  const { notice, error } = await searchParams;
  return (
    <Shell locale={locale} user={user}>
      <h1>{t(locale, "contact")}</h1>
      <p>{locale === "zh" ? "寫信到 hello@formosa-review.example，或使用下面的表單。範例信箱不會收信。" : "Write to hello@formosa-review.example or use the form. The example address does not receive mail."}</p>
      {notice ? <p className="notice">{notice}</p> : null}
      {error ? <p className="error">{error}</p> : null}
      <form className="stack" action={contactAction}>
        <input className="honeypot" name="company_website" tabIndex={-1} autoComplete="off" />
        <input name="name" required placeholder={locale === "zh" ? "名稱" : "Name"} />
        <input name="email" type="email" required placeholder="Email" />
        <textarea name="message" required minLength={10} />
        <button type="submit">{locale === "zh" ? "送出" : "Send"}</button>
      </form>
    </Shell>
  );
}
