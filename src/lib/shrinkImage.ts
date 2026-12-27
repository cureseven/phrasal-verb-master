const MAX_WIDTH = 1600;
const QUALITY = 0.85;

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * 送る前に画像を小さくする。描き直すので、写真に入っている位置情報などは残らない。
 * GIF は描き直すと動かなくなるので、そのまま返す
 */
export async function shrinkImage(file: File): Promise<Blob> {
  if (file.type === 'image/gif') {
    return file;
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('画像を縮小できませんでした。');
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // WebP で書き出せないブラウザでは PNG が返るので、そのときは JPEG にする
  const webp = await toBlob(canvas, 'image/webp');
  const blob = webp?.type === 'image/webp' ? webp : await toBlob(canvas, 'image/jpeg');
  if (!blob) {
    throw new Error('画像を変換できませんでした。');
  }
  return blob;
}
