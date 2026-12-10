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

// GA4の計測ID。HTMLに埋め込まれて誰でも見られる値なので秘密情報ではない。cureseven.tokyo の全サイトで共通のプロパティ。
const GA_MEASUREMENT_ID = "G-FY02J7EP4Z";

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

  return (
    <html
      lang={HTML_LANG[lang]}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={lang}>
          <AuthProvider>
            <Header />
            {children}
            <Footer />
          </AuthProvider>
        </I18nProvider>
      </body>
      {/* 管理画面は別のレイアウトなので計測しない。プレビューやローカルの閲覧も数えないよう本番だけで読み込む */}
      {process.env.VERCEL_ENV === "production" && <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />}
    </html>
  );
}
