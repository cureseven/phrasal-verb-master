import { ImageResponse } from 'next/og';
import type { VerbIllustration } from '@/server/services/verbsService';

// SNSでシェアしたときに出る画像（PNG）。イラストはSVGでSNSに使えないため、句動詞と一緒にここで描き直す。
// 文字は英語だけにして、日本語・中国語のフォントを読み込まずに済ませる
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

interface Subject {
  /** 副詞/前置詞のページでは null */
  verb: string | null;
  /** 動詞のページでは null */
  particle: string | null;
  illustration: VerbIllustration | null;
}

/** 画像に埋め込むためのデータURL。取れなくても文字だけの画像は出せるので、失敗は記録して null を返す */
async function loadIllustration(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`status ${res.status}`);
    }
    return `data:image/svg+xml;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch (error) {
    console.error(`シェア画像のイラストを読み込めませんでした: ${url}`, error);
    return null;
  }
}

export async function renderShareImage({ verb, particle, illustration }: Subject) {
  // イラストが無い句動詞は、文字だけの画像にする
  const src = illustration ? await loadIllustration(illustration.url) : null;
  // 左にイラスト、右に句動詞とサービス名。イラストは縦横比を保ってこの枠に収める
  const scale = illustration ? Math.min(600 / illustration.width, 510 / illustration.height) : 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 48,
          padding: 60,
          background: '#fff7ed',
        }}
      >
        {illustration && src && (
          <img
            src={src}
            alt=""
            width={Math.round(illustration.width * scale)}
            height={Math.round(illustration.height * scale)}
            style={{ borderRadius: 32 }}
          />
        )}
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center' }}>
          {/* 長い句動詞は、副詞/前置詞を次の行に送る */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22, fontSize: 84, color: '#111827' }}>
            {verb && <span>{verb}</span>}
            {particle && <span style={{ color: '#059669' }}>{particle}</span>}
          </div>
          <div style={{ display: 'flex', marginTop: 24, fontSize: 30, color: '#9ca3af' }}>Phrasal Verb Master</div>
        </div>
      </div>
    ),
    SHARE_IMAGE_SIZE
  );
}
