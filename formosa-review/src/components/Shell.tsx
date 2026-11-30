import Link from "next/link";
import { logoutAction, setLocale } from "@/app/actions";
import type { Locale } from "@/lib/catalog";
import { otherLocale, t } from "@/lib/i18n";
import type { SessionUser } from "@/lib/auth";

export function Logo() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#f4efe4" />
      <path d="M7 24c4-8 8-12 11-12s6 3 11 12" fill="none" stroke="#1e4a38" strokeWidth="2" />
      <circle cx="18" cy="14" r="2" fill="#e15a2b" />
    </svg>
  );
}

export function Shell({
  locale,
  user,
  children,
}: {
  locale: Locale;
  user: SessionUser | null;
  children: React.ReactNode;
}) {
  const next = otherLocale(locale);
  return (
    <>
      <header className="site">
        <div className="wrap bar">
          <Link className="brand" href="/">
            <Logo />
            {t(locale, "brand")}
          </Link>
          <nav>
            <Link href="/directory/business">{t(locale, "businesses")}</Link>
            <Link href="/directory/service">{t(locale, "services")}</Link>
            <Link href="/directory/product">{t(locale, "products")}</Link>
            <Link href="/cities/taipei">{t(locale, "cities")}</Link>
            {user ? <Link href="/account">{t(locale, "account")}</Link> : <Link href="/login">{t(locale, "login")}</Link>}
            {user?.role === "admin" ? <Link href="/admin">{t(locale, "admin")}</Link> : null}
            <form action={setLocale.bind(null, next)}>
              <button className="text-btn" type="submit">{t(locale, "language")}</button>
            </form>
            {user ? (
              <form action={logoutAction}>
                <button className="text-btn" type="submit">{t(locale, "logout")}</button>
              </form>
            ) : null}
          </nav>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer>
        <div className="wrap">
          <nav>
            <Link href="/legal/privacy">{t(locale, "privacy")}</Link>
            <Link href="/legal/terms">{t(locale, "terms")}</Link>
            <Link href="/legal/guidelines">{t(locale, "guidelines")}</Link>
            <Link href="/legal/sponsorship">{t(locale, "sponsorship")}</Link>
            <Link href="/contact">{t(locale, "contact")}</Link>
          </nav>
          <p className="muted">© {new Date().getFullYear()} {t(locale, "brand")}</p>
        </div>
      </footer>
    </>
  );
}
