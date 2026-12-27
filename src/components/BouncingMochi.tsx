import Image from 'next/image';
import { mediaUrl } from '@/lib/media';

interface Props {
  /** 置き場所 */
  className: string;
}

// ぽよぽよ跳ねる2体（飾りなので alt は空）。重なったものも押せるように、クリックは素通しする
export function BouncingMochi({ className }: Props) {
  const src = mediaUrl('illustrations/mochi-bounce-0609e1dd.webp');
  if (!src) {
    return null;
  }
  return (
    <Image
      src={src}
      alt=""
      width={156}
      height={80}
      unoptimized
      className={`pointer-events-none h-auto w-28 sm:w-38 ${className}`}
    />
  );
}
