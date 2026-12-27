import { Prisma } from '@/generated/prisma/client';
import { Locale } from '@/i18n/config';
import { PublicPhrasalVerb, toPublicVerb, VerbsService } from './verbsService';

const verbsService = new VerbsService();

export class QuizService {
  /** unseenBy を渡すと、その人の未確認（覚えた・覚えてないのどちらも無い）の語だけから出す。残っていなければ null */
  async getNextCard(
    locale: Locale,
    mode?: string,
    word?: string,
    unseenBy?: string
  ): Promise<PublicPhrasalVerb | null> {
    const scope: Prisma.PhrasalVerbWhereInput = unseenBy
      ? { userPhraseStatuses: { none: { userId: unseenBy } } }
      : {};
    let whereClause: Prisma.PhrasalVerbWhereInput = {};

    if (mode && word) {
      if (mode === 'verb_fixed') {
        whereClause = { verb: word };
      } else if (mode === 'particle_fixed') {
        whereClause = { particle: word };
      }
    }

    let verbs = await verbsService.findForQuiz({ ...scope, ...whereClause });

    if (verbs.length === 0) {
      verbs = await verbsService.findForQuiz(scope);
    }

    if (verbs.length === 0 && unseenBy) {
      return null;
    }

    if (verbs.length === 0) {
      throw new Error('No phrasal verbs found in database.');
    }

    const target = verbs[Math.floor(Math.random() * verbs.length)];
    return toPublicVerb(target, locale);
  }
}
