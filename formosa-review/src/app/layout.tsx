import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "福爾摩沙點評 Formosa Review", template: "%s · 福爾摩沙點評" },
  description: "臺灣店家、服務與產品的點評目錄。Reviews of businesses, services, and products in Taiwan.",
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = process.env.GA_MEASUREMENT_ID?.trim();
  return (
    <html lang="zh-Hant">
      <body>
        {children}
        {ga ? (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(ga)});`,
              }}
            />
          </>
        ) : null}
      </body>
    </html>
  );
}
