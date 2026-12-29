/** 検索エンジンやAIなどの巡回を、名乗り（User-Agent）で見分ける */
const BOT_PATTERN =
  /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|chatgpt-user|claude-user|perplexity-user|curl|wget|python-requests|go-http-client/i;

/** 名乗らないものも巡回とみなす */
export function isBot(req: Request): boolean {
  const userAgent = req.headers.get('user-agent');
  return !userAgent || BOT_PATTERN.test(userAgent);
}

/** プレビュー環境の閲覧は数えない（ローカルは VERCEL_ENV がないので数える） */
export const isPreviewDeployment = () =>
  process.env.VERCEL_ENV !== undefined && process.env.VERCEL_ENV !== 'production';
