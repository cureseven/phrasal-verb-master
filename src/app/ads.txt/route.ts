import { adsTxtLine, getAdsenseConfig } from '@/lib/adsense';

// AdSense が「このサイトで広告を出してよい運営者」を確認するためのファイル（/ads.txt）。
// 運営者IDは環境変数から作るので、本番で広告の設定があるときだけ中身を返す。
export function GET(): Response {
  const config = getAdsenseConfig();
  if (!config) {
    return new Response('Not Found', { status: 404 });
  }
  return new Response(`${adsTxtLine(config.publisherId)}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
