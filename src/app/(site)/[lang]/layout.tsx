import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Geist, Geist_Mono } from "next/font/google";
import "../../globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { I18nProvider } from "@/i18n/I18nContext";
import { HTML_LANG, isLocale, LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { GoogleAnalytics } from "@next/third-parties/google";
import Script from "next/script";
import { ANCHOR_AD_SPACE_CLASS, adsenseScriptSrc, getAdsenseConfig, isAdPreview } from "@/lib/adsense";
import { AdPreviewBar } from "@/components/AdPreviewBar";

// GA4の計測ID（Phrasal Verb Master専用のストリーム）。HTMLに埋め込まれて誰でも見られる値なので秘密情報ではないが、アプリごとにストリームを分けるため環境変数で渡す。
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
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
    title: "Phrasal Verb Master",
    description: getDictionary(lang).meta.description,
    alternates: {
      languages: Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], `/${l}`])),
    },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) {
    notFound();
  }

  const adsense = getAdsenseConfig();
  const adPreview = isAdPreview();

  return (
    <html
      lang={HTML_LANG[lang]}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* 広告を出すときは、画面の下に出るアンカー広告がボタンや本文に重ならないよう、下に余白を空ける */}
      <body className={`min-h-full flex flex-col${adsense || adPreview ? ` ${ANCHOR_AD_SPACE_CLASS}` : ""}`}>
        <I18nProvider locale={lang}>
          <AuthProvider>
            <Header />
            {children}
            <Footer />
          </AuthProvider>
        </I18nProvider>
        {adPreview && <AdPreviewBar />}
      </body>
      {/* 管理画面は別のレイアウトなので計測しない。プレビューやローカルの閲覧も数えないよう、本番で、かつIDが設定されているときだけ読み込む */}
      {process.env.VERCEL_ENV === "production" && GA_MEASUREMENT_ID && (
        <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />
      )}
      {/* Google AdSense（自動広告）。管理画面はこのレイアウトを使わないので広告は出ない。
          出す広告の種類（アンカー広告だけ）は AdSense の管理画面で設定する */}
      {adsense && (
        <Script
          src={adsenseScriptSrc(adsense.clientId)}
          strategy="afterInteractive"
          crossOrigin="anonymous"
        />
      )}
    </html>
  );
}
