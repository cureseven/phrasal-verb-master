import { createHash } from 'node:crypto';
import { AwsClient } from 'aws4fetch';
import { mediaUrl } from '@/lib/media';
import { HttpError } from '@/server/http';

const BUCKET = 'phrasal-verb-media';

const EXTENSIONS = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
} as const;

export type ImageType = keyof typeof EXTENSIONS;

export function isImageType(value: string): value is ImageType {
  return value in EXTENSIONS;
}

/** ブログの画像を R2 に置き、公開URLを返す。同じ中身の画像は同じURLになる */
export async function putBlogImage(data: ArrayBuffer, type: ImageType): Promise<string> {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
  const hash = createHash('sha256').update(new Uint8Array(data)).digest('hex').slice(0, 16);
  const key = `blog/${hash}.${EXTENSIONS[type]}`;
  const publicUrl = mediaUrl(key);

  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !publicUrl) {
    console.error('R2 の環境変数が足りないため、画像を保存できません');
    throw new HttpError('Image storage is not configured.', 500);
  }

  const client = new AwsClient({
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    service: 's3',
    region: 'auto',
  });
  const response = await client.fetch(`https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${BUCKET}/${key}`, {
    method: 'PUT',
    body: data,
    headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
  if (!response.ok) {
    console.error('R2 への画像の保存に失敗しました:', response.status, await response.text());
    throw new HttpError(`Couldn't save the image (storage responded ${response.status}).`, 502);
  }
  return publicUrl;
}
