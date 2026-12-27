import Image from 'next/image';
import { mediaUrl } from '@/lib/media';

// 機能要望を受け付ける Google フォーム
const REQUEST_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSdEj0nA256qOSPlJJndEtY7o5YfiMLjXPVmi7P2f-T0rkq1aA/viewform';

/** 紙飛行機に乗った鏡餅と speak up。押すと要望フォームが別のタブで開く */
export function SpeakUpLink() {
  const src = mediaUrl('illustrations/speak-up-ffbd2372.svg');

  return (
    <a
      href={REQUEST_FORM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="mx-auto mt-8 flex w-fit flex-col items-center text-sm font-semibold text-indigo-600 hover:underline"
    >
      {src && <Image src={src} alt="" width={260} height={180} unoptimized className="h-auto w-40" />}
      speak up ↗
    </a>
  );
}
