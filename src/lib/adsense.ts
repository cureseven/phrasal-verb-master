// Google AdSense の設定。
// 広告の種類（画面の上下に出るアンカー広告だけにする、動画・全画面の広告は出さない）は、
// コードではなく AdSense の管理画面の「自動広告」と「広告のブロック」で設定する。

// サイト運営者ID（ca-pub- で始まる値）。HTMLや ads.txt で誰でも見られる値なので秘密情報ではないが、
// 本番だけで広告を出すために環境変数で渡す。
const CLIENT_ID_PATTERN = /^ca-pub-\d{10,20}$/;

export type AdsenseConfig = {
  clientId: string; // 例: ca-pub-1234567890123456
  publisherId: string; // ads.txt 用。例: pub-1234567890123456
};

// 本番（Vercel の production）で、かつ正しい形のIDが設定されているときだけ設定を返す。
// プレビューやローカルでは広告を出さない（自分の閲覧で表示回数を水増ししないため）。
export function getAdsenseConfig(
  env: { clientId: string | undefined; vercelEnv: string | undefined } = {
    clientId: process.env.NEXT_PUBLIC_ADSENSE_CLIENT,
    vercelEnv: process.env.VERCEL_ENV,
  },
): AdsenseConfig | null {
  if (env.vercelEnv !== 'production' || !env.clientId) {
    return null;
  }
  const clientId = env.clientId.trim();
  if (!CLIENT_ID_PATTERN.test(clientId)) {
    // 設定ミスを黙って握りつぶさない。ビルドログ・関数ログに残す
    console.error(
      `NEXT_PUBLIC_ADSENSE_CLIENT の形が正しくありません（ca-pub- と数字の形が必要）。広告は読み込みません: "${clientId}"`,
    );
    return null;
  }
  return { clientId, publisherId: clientId.replace(/^ca-/, '') };
}

// 画面の下に出るアンカー広告に重ならないよう、本文の下に空ける余白
export const ANCHOR_AD_SPACE_CLASS = 'pb-[120px]';

// ローカルで見た目を確かめるためのダミーの帯を出すか。
// 本物の広告は審査済みの本番サイトにしか出ないので、開発サーバー（next dev）で
// NEXT_PUBLIC_AD_PREVIEW=1 のときだけ、同じくらいの高さの帯を出して重なりを確認する。本番のビルドでは必ず false
export function isAdPreview(
  env: { nodeEnv: string | undefined; flag: string | undefined } = {
    nodeEnv: process.env.NODE_ENV,
    flag: process.env.NEXT_PUBLIC_AD_PREVIEW,
  },
): boolean {
  return env.nodeEnv === 'development' && env.flag === '1';
}

// AdSense のスクリプトの読み込み先
export function adsenseScriptSrc(clientId: string): string {
  return `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
}

// ads.txt の1行。f08c47fec0942fa0 は Google の認証機関ID（全サイト共通の固定値）
export function adsTxtLine(publisherId: string): string {
  return `google.com, ${publisherId}, DIRECT, f08c47fec0942fa0`;
}
