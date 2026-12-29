import Image from 'next/image';

/** 管理画面の記事一覧に出す小さな画像（16:9）。画像の無い記事も並びがそろうように、アイコンを置く */
export function PostThumbnail({ url, className }: { url: string | null; className: string }) {
  return (
    <Image
      src={url ?? '/icon.svg'}
      alt=""
      width={96}
      height={54}
      unoptimized
      className={`shrink-0 ${className} ${url ? 'object-cover' : 'bg-indigo-50 object-contain p-1'}`}
    />
  );
}
