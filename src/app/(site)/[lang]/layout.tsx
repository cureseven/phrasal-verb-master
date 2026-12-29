import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Geist, Geist_Mono, Modak } from "next/font/google";
import "../../globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { I18nProvider } from "@/i18n/I18nContext";
import { HTML_LANG, isLocale, LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { gaOptOutScript } from "@/lib/gaOptOut";
import { SITE_URL } from "@/lib/site";
import { ThemeScript } from "@/components/ThemeScript";
import { GoogleAnalytics } from "@next/third-parties/google";

// GA4の計測ID（Phrasal Verb Master専用のストリーム）。HTMLに埋め込まれて誰でも見られる値なので秘密情報ではないが、アプリごとにストリームを分けるため環境変数で渡す。
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID;
// プレビューやローカルの閲覧は数えないよう、本番で、かつIDが設定されているときだけ読み込む
const GA_ID = process.env.VERCEL_ENV === "production" ? GA_MEASUREMENT_ID : undefined;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// ヘッダーのロゴの文字だけに使う
const logoFont = Modak({
  variable: "--font-logo-face",
  weight: "400",
  subsets: ["latin"],
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) {
    return {};
  }
  return {
    metadataBase: new URL(SITE_URL),
    title: "Phrasal Verb Master",
    description: getDictionary(lang).meta.description,
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }

  return (
    <html
      lang={HTML_LANG[lang]}
      className={`${geistSans.variable} ${geistMono.variable} ${logoFont.variable} h-full antialiased`}
      // data-theme は描画前にインラインスクリプトが付けるので、サーバーのHTMLとの差を許す
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
        {/* HTMLを読んだ時点で動けばよいので、描き直しでは実行されなくてかまわない */}
        {GA_ID && <script dangerouslySetInnerHTML={{ __html: gaOptOutScript(GA_ID) }} />}
      </head>
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={lang}>
          <AuthProvider>
            <Header />
            {children}
            <Footer />
          </AuthProvider>
        </I18nProvider>
      </body>
      {/* 管理画面は別のレイアウトなので計測しない */}
      {GA_ID && <GoogleAnalytics gaId={GA_ID} />}
    </html>
  );
}
