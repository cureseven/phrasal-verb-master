// R2（Cloudflare）に置いた画像の公開URLを作る。未設定の環境（CIなど）では画像を出さない。
const MEDIA_BASE_URL = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, '');

export function mediaUrl(objectKey: string): string | null {
  if (!MEDIA_BASE_URL) {
    return null;
  }
  return `${MEDIA_BASE_URL}/${objectKey.replace(/^\/+/, '')}`;
}
