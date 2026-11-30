import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { setupAdmin } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { sql } from "@/lib/db";
import { readyDb } from "@/lib/queries";

export const metadata = { title: "Setup", robots: { index: false, follow: false } };

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await readyDb();
  const admins = await sql("select id from users where role = 'admin'");
  if (admins.length) redirect("/login");
  const locale = await getLocale();
  const user = await currentUser();
  const { error } = await searchParams;
  const needsToken = Boolean(process.env.ADMIN_BOOTSTRAP_TOKEN) || (process.env.NODE_ENV === "production" && Boolean(process.env.DATABASE_URL));
  return (
    <Shell locale={locale} user={user}>
      <h1>{locale === "zh" ? "建立第一位管理員" : "Create the first administrator"}</h1>
      <p className="muted">{locale === "zh" ? "此頁只在還沒有管理員時可用。" : "This page is available only while no administrator exists."}</p>
      {error ? <p className="error">{error}</p> : null}
      <form className="stack" action={setupAdmin}>
        {needsToken ? <label>Bootstrap token<input name="token" type="password" required /></label> : null}
        <label>Name<input name="name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" minLength={10} required /></label>
        <button type="submit">{locale === "zh" ? "建立" : "Create"}</button>
      </form>
    </Shell>
  );
}
