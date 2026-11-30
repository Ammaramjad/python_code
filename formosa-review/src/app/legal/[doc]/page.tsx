import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { currentUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";

const DOCS = {
  privacy: {
    zh: ["隱私權政策", "我們收集帳號、點評、檢舉與聯絡表單內容，用來經營目錄與防止濫用。我們不出售個人資料，也不讓店家付費提高評分。分析工具只有在設定 GA_MEASUREMENT_ID 後才載入。"],
    en: ["Privacy policy", "We store accounts, reviews, reports, and contact messages to operate the directory and limit abuse. We do not sell personal data, and businesses cannot pay for a higher rating. Analytics loads only when GA_MEASUREMENT_ID is configured."],
  },
  terms: {
    zh: ["使用條款", "你必須以親身經驗撰寫點評。禁止假造消費、騷擾與大量灌評。管理員可拒絕或下架內容。店家回覆不得修改原始評分。"],
    en: ["Terms of use", "Reviews must describe a firsthand experience. Fabricated visits, harassment, and review stuffing are prohibited. Administrators may reject or remove content. A business response cannot change the original rating."],
  },
  guidelines: {
    zh: ["點評準則", "寫下你實際遇到的事，避免人身攻擊與與體驗無關的廣告。新點評與修改都會先顯示為審核中，通過後才公開計入分數。範例資料會標示「範例資料」，不是真實顧客經驗。"],
    en: ["Review guidelines", "Describe what you actually experienced. Skip personal attacks and unrelated ads. New reviews and edits stay pending until approved, and only then count toward the score. Rows marked sample data are not real customer experiences."],
  },
  sponsorship: {
    zh: ["贊助揭露", "若未來有贊助內容，頁面會標示贊助。贊助不能購買星等、排序名次或刪除負評。目前沒有付費排名方案。"],
    en: ["Sponsorship disclosure", "Sponsored material, if added later, will be labelled. Sponsorship cannot buy stars, rank, or deletion of criticism. There is no paid ranking product."],
  },
} as const;

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  return { title: doc, alternates: { canonical: `/legal/${doc}` } };
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  if (!(doc in DOCS)) notFound();
  const locale = await getLocale();
  const user = await currentUser();
  const copy = DOCS[doc as keyof typeof DOCS][locale];
  return (
    <Shell locale={locale} user={user}>
      <h1>{copy[0]}</h1>
      <p>{copy[1]}</p>
    </Shell>
  );
}
