import { prisma } from '@/server/lib/prisma';
import type { SpeechKind, SpeechRanking } from '@/lib/speechKind';

const RANKING_LIMIT = 50;
const MAX_TEXT_LENGTH = 300;

export class SpeechService {
  /** このサイトに載っている言葉なら、その種類を返す。それ以外は null */
  private async kindOf(text: string): Promise<SpeechKind | null> {
    const [verb, ...rest] = text.split(' ');
    const particle = rest.join(' ');
    const isPhrase = particle
      ? (await prisma.phrasalVerb.count({ where: { verb, particle } })) > 0
      : (await prisma.verb.count({ where: { name: verb } })) > 0;
    if (isPhrase) {
      return 'phrase';
    }
    return (await prisma.phrasalVerbExample.count({ where: { sentenceEn: text } })) > 0 ? 'example' : null;
  }

  /**
   * 再生された回数を1増やす。ログインなしで呼べるため、サイトに載っている言葉だけを数え、
   * 好きな文字列を書き込めないようにする。数えなかったときは false
   */
  async record(text: string): Promise<boolean> {
    const kind = text.length <= MAX_TEXT_LENGTH ? await this.kindOf(text) : null;
    if (!kind) {
      return false;
    }
    await prisma.speechCount.upsert({
      where: { text },
      create: { text, kind, count: 1 },
      update: { count: { increment: 1 } },
    });
    return true;
  }

  async getRanking(): Promise<SpeechRanking> {
    const top = (kind: SpeechKind) =>
      prisma.speechCount.findMany({
        where: { kind },
        select: { text: true, count: true },
        orderBy: [{ count: 'desc' }, { text: 'asc' }],
        take: RANKING_LIMIT,
      });
    const [phrase, example] = await Promise.all([top('phrase'), top('example')]);
    return { phrase, example };
  }
}
