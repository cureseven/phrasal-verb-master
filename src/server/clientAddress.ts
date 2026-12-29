/** 接続元のIP。Vercel はこのヘッダーを実際の接続元で上書きするので、利用者は偽れない */
export function clientAddress(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}
