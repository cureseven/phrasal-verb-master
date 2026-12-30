import { searchVerbs } from '@/lib/searchVerbs';
import { buildFacets, type FacetAxis } from '@/lib/verbFacets';
import { PREVIEW_SIZE, type VerbPreview } from '@/lib/verbPreview';
import { LearningStatus, Prisma } from '@/generated/prisma/client';
import { prisma } from '@/server/lib/prisma';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/i18n/config';
import { mediaUrl } from '@/lib/media';
import { parseVerbExplanation, type VerbExplanation } from '@/lib/verbExplanation';
import { toVerbSlug } from '@/lib/verbSlug';

const STATUS_MAP: Record<string, LearningStatus> = {
  memorized: LearningStatus.MEMORIZED,
  review_needed: LearningStatus.REVIEW_NEEDED,
};

const VERB_INCLUDE = {
  translations: true,
  examples: { orderBy: { order: 'asc' }, include: { translations: true } },
  illustration: true,
} satisfies Prisma.PhrasalVerbInclude;

type VerbWithRelations = Prisma.PhrasalVerbGetPayload<{ include: typeof VERB_INCLUDE }>;

export type LocalizedText = Record<Locale, string>;

/** 一般向けAPIのレスポンス。指定した1言語の意味・訳だけを返す。 */
export interface PublicPhrasalVerb {
  id: string;
  verb: string;
  particle: string;
  meaning: string;
  /** @deprecated 移行期間中の互換用。フロントが meaning に移行したら削除する */
  meaningJa: string;
  examples: {
    sentenceEn: string;
    translation: string;
    /** @deprecated 移行期間中の互換用。フロントが translation に移行したら削除する */
    sentenceJa: string;
  }[];
  illustration: VerbIllustration | null;
}

/** 管理画面向けAPIのレスポンス。全言語の意味・訳をまとめて返す。 */
export interface AdminPhrasalVerb {
  id: string;
  verb: string;
  particle: string;
  meanings: LocalizedText;
  examples: { sentenceEn: string; translations: LocalizedText }[];
}

export interface ExampleInput {
  sentenceEn: string;
  translations: LocalizedText;
}

export interface ListVerbsParams {
  verb?: string;
  particle?: string;
  status?: string;
  userId?: string;
  locale: Locale;
}

// 指定言語の翻訳が無い場合（バックフィル前など）は既定の言語にフォールバックする
function pickTranslation<T extends { locale: string }>(
  translations: T[],
  locale: Locale,
  text: (t: T) => string
): string | undefined {
  const found =
    translations.find((t) => t.locale === locale) ??
    translations.find((t) => t.locale === DEFAULT_LOCALE);
  return found ? text(found) : undefined;
}

// 管理画面の編集フォーム用。未登録の言語は空文字にする。
function toLocalizedText<T extends { locale: string }>(
  translations: T[],
  text: (t: T) => string
): LocalizedText {
  return Object.fromEntries(
    LOCALES.map((locale) => {
      const found = translations.find((t) => t.locale === locale);
      return [locale, found ? text(found) : ''];
    })
  ) as LocalizedText;
}

/** 登録が無い・公開URLの設定が無いときは null */
function toIllustration(
  found: { objectKey: string; width: number; height: number } | null
): VerbIllustration | null {
  const url = found ? mediaUrl(found.objectKey) : null;
  return found && url ? { url, width: found.width, height: found.height } : null;
}

export function toPublicVerb(verb: VerbWithRelations, locale: Locale): PublicPhrasalVerb {
  return {
    id: verb.id,
    verb: verb.verb,
    particle: verb.particle,
    meaning: pickTranslation(verb.translations, locale, (t) => t.meaning) ?? verb.meaningJa,
    meaningJa: verb.meaningJa,
    examples: verb.examples.map((ex) => ({
      sentenceEn: ex.sentenceEn,
      translation: pickTranslation(ex.translations, locale, (t) => t.sentence) ?? ex.sentenceJa,
      sentenceJa: ex.sentenceJa,
    })),
    illustration: toIllustration(verb.illustration),
  };
}

function toAdminVerb(verb: VerbWithRelations): AdminPhrasalVerb {
  return {
    id: verb.id,
    verb: verb.verb,
    particle: verb.particle,
    meanings: toLocalizedText(verb.translations, (t) => t.meaning),
    examples: verb.examples.map((ex) => ({
      sentenceEn: ex.sentenceEn,
      translations: toLocalizedText(ex.translations, (t) => t.sentence),
    })),
  };
}

function exampleCreateData(examples: ExampleInput[]) {
  return examples.map((ex, i) => ({
    sentenceEn: ex.sentenceEn,
    // 旧カラムは削除するまでNOT NULLなので日本語を入れておく
    sentenceJa: ex.translations.ja,
    order: i + 1,
    translations: {
      create: LOCALES.map((locale) => ({ locale, sentence: ex.translations[locale] })),
    },
  }));
}

/** 動詞のページ（verbs）と、副詞/前置詞のページ（particles）。URLの区切りも同じ文字列 */
export type HubKind = 'verbs' | 'particles';

export interface Hub {
  name: string;
  meaning: string;
  illustration: VerbIllustration | null;
  phrasals: PublicPhrasalVerb[];
}

export interface VerbIllustration {
  url: string;
  width: number;
  height: number;
}

const RELATED_LIMIT = 5;

/** 詳細ページの「似た句動詞」 */
export interface DetailRelated {
  /** 副詞/前置詞が同じで、動詞が違うもの */
  sameParticle: PublicPhrasalVerb[];
  /** 動詞が同じで、副詞/前置詞が違うもの */
  sameVerb: PublicPhrasalVerb[];
  /** 表示しきれずに残っている件数 */
  sameParticleRest: number;
  sameVerbRest: number;
}

/** 「覚えた」の数が多い順、同数なら登録の早い順（idはUUIDで順序の意味が無いため、最後の決め手にだけ使う）に並べる */
export function rankByMemorized<T extends { id: string; createdAt: Date }>(
  verbs: T[],
  memorizedCount: (v: T) => number
): T[] {
  return [...verbs].sort(
    (a, b) =>
      memorizedCount(b) - memorizedCount(a) ||
      a.createdAt.getTime() - b.createdAt.getTime() ||
      a.id.localeCompare(b.id)
  );
}

export class VerbsService {
  async list({ verb, particle, status, userId, locale }: ListVerbsParams) {
    const where: Prisma.PhrasalVerbWhereInput = {};

    if (verb) {
      where.verb = verb;
    }
    if (particle) {
      where.particle = particle;
    }

    // ステータスフィルターはログインユーザーのみ有効。未ログインなら無視する。
    const learningStatus = status ? STATUS_MAP[status] : undefined;
    if (learningStatus && userId) {
      where.userPhraseStatuses = {
        some: { userId, status: learningStatus },
      };
    }

    const verbs = await prisma.phrasalVerb.findMany({
      where,
      orderBy: [{ verb: 'asc' }, { particle: 'asc' }],
      include: VERB_INCLUDE,
    });
    return verbs.map((v) => toPublicVerb(v, locale));
  }

  /** 未ログイン向けの一覧。画面と同じ検索・絞り込みをして、先頭の1行ぶんと件数だけを返す */
  async preview({ keyword, axis, word, locale }: { keyword: string; axis: FacetAxis; word: string; locale: Locale }): Promise<VerbPreview> {
    const all = await this.list({ locale });
    const matched = searchVerbs(all, keyword);
    const selected = matched.filter((v) => !word || v[axis] === word);
    return {
      verbs: selected.slice(0, PREVIEW_SIZE),
      total: selected.length,
      facets: buildFacets(all, matched, axis),
    };
  }

  async getById(id: string, locale: Locale) {
    const verb = await prisma.phrasalVerb.findUnique({ where: { id }, include: VERB_INCLUDE });
    return verb ? toPublicVerb(verb, locale) : null;
  }

  async getByIdForAdmin(id: string) {
    const verb = await prisma.phrasalVerb.findUnique({ where: { id }, include: VERB_INCLUDE });
    return verb ? toAdminVerb(verb) : null;
  }

  async exists(id: string) {
    const count = await prisma.phrasalVerb.count({ where: { id } });
    return count > 0;
  }

  async create(data: {
    verb: string;
    particle: string;
    meanings: LocalizedText;
    examples: ExampleInput[];
  }) {
    const created = await prisma.phrasalVerb.create({
      data: {
        verb: data.verb,
        particle: data.particle,
        // 旧カラムは削除するまでNOT NULLなので日本語を入れておく
        meaningJa: data.meanings.ja,
        translations: {
          create: LOCALES.map((locale) => ({ locale, meaning: data.meanings[locale] })),
        },
        examples: { create: exampleCreateData(data.examples) },
      },
      include: VERB_INCLUDE,
    });
    return toAdminVerb(created);
  }

  async update(id: string, data: { meanings: LocalizedText; examples: ExampleInput[] }) {
    const updated = await prisma.$transaction(async (tx) => {
      // 例文の訳は例文に連鎖削除されるので、例文ごと作り直す
      await tx.phrasalVerbExample.deleteMany({ where: { phrasalVerbId: id } });
      await tx.phrasalVerbTranslation.deleteMany({ where: { phrasalVerbId: id } });
      return tx.phrasalVerb.update({
        where: { id },
        data: {
          meaningJa: data.meanings.ja,
          translations: {
            create: LOCALES.map((locale) => ({ locale, meaning: data.meanings[locale] })),
          },
          examples: { create: exampleCreateData(data.examples) },
        },
        include: VERB_INCLUDE,
      });
    });
    return toAdminVerb(updated);
  }

  async delete(id: string) {
    return prisma.phrasalVerb.delete({ where: { id } });
  }

  async getRelated(type: 'verb' | 'particle', value: string, locale: Locale) {
    const verbs = await prisma.phrasalVerb.findMany({
      where: type === 'verb' ? { verb: value } : { particle: value },
      orderBy: [{ verb: 'asc' }, { particle: 'asc' }],
      include: VERB_INCLUDE,
    });
    return verbs.map((v) => toPublicVerb(v, locale));
  }

  /** 詳細ページ用。動詞と副詞/前置詞の組み合わせで1件引く */
  async getByVerbAndParticle(verb: string, particle: string, locale: Locale) {
    const found = await prisma.phrasalVerb.findFirst({
      where: { verb, particle },
      include: VERB_INCLUDE,
    });
    return found ? toPublicVerb(found, locale) : null;
  }

  /** 動詞と副詞/前置詞の組み合わせをまとめて引く。返す順は渡した順 */
  async getByPhrases(phrases: { verb: string; particle: string }[], locale: Locale) {
    if (phrases.length === 0) {
      return [];
    }
    const found = await prisma.phrasalVerb.findMany({
      where: { OR: phrases.map(({ verb, particle }) => ({ verb, particle })) },
      include: VERB_INCLUDE,
    });
    return phrases.flatMap(({ verb, particle }) =>
      found.filter((v) => v.verb === verb && v.particle === particle).map((v) => toPublicVerb(v, locale))
    );
  }

  /** 詳細ページ用のイメージイラスト。登録が無い・公開URLの設定が無いときは null */
  /** 解説と、似た表現ごとのページ（表現 → スラッグ）と絵。解説が無ければ null */
  async getExplanation(
    phrasalVerbId: string,
    locale: Locale,
  ): Promise<{ content: VerbExplanation; links: Record<string, string>; pictures: Record<string, VerbIllustration> } | null> {
    const found = await prisma.phrasalVerbExplanation.findUnique({
      where: { phrasalVerbId_locale: { phrasalVerbId, locale } },
    });
    if (!found) {
      return null;
    }
    const content = parseVerbExplanation(found.content);
    if (!content) {
      console.error(`Invalid explanation content: ${phrasalVerbId} (${locale})`);
      return null;
    }
    const phrases = content.similar.map(({ phrase }) => {
      const [verb, ...particle] = phrase.split(' ');
      return { verb, particle: particle.join(' ') };
    });
    const existing = await prisma.phrasalVerb.findMany({
      where: { OR: phrases.filter(({ particle }) => particle) },
      select: { verb: true, particle: true, illustration: true },
    });
    const links = Object.fromEntries(existing.map(({ verb, particle }) => [`${verb} ${particle}`, toVerbSlug(verb, particle)]));
    // 同じ表現にはどこでも同じ絵を出すため、ページの挿絵を優先する
    const pageImages = new Map(existing.map((row) => [`${row.verb} ${row.particle}`, row.illustration]));
    const pictures = Object.fromEntries(
      content.similar.flatMap(({ phrase, image }) => {
        const own = image ? { objectKey: image.key, width: image.width, height: image.height } : null;
        const picture = toIllustration(pageImages.get(phrase) ?? null) ?? toIllustration(own);
        return picture ? [[phrase, picture]] : [];
      }),
    );
    return { content, links, pictures };
  }

  async getIllustration(phrasalVerbId: string): Promise<VerbIllustration | null> {
    const found = await prisma.phrasalVerbIllustration.findUnique({
      where: { phrasalVerbId },
      select: { objectKey: true, width: true, height: true },
    });
    return toIllustration(found);
  }

  /** 動詞・副詞/前置詞そのもののページ。verbs / particles テーブルに登録した語だけで、無ければ null */
  async getHub(kind: HubKind, name: string, locale: Locale): Promise<Hub | null> {
    const found = await (kind === 'verbs'
      ? prisma.verb.findUnique({ where: { name } })
      : prisma.particle.findUnique({ where: { name } }));
    if (!found) {
      return null;
    }
    const phrasals = await prisma.phrasalVerb.findMany({
      // put up with のような3語の形は、副詞/前置詞の先頭の語（up）のページに載せる
      where: kind === 'verbs' ? { verb: name } : { OR: [{ particle: name }, { particle: { startsWith: `${name} ` } }] },
      include: VERB_INCLUDE,
      orderBy: [{ verb: 'asc' }, { particle: 'asc' }],
    });
    const meanings: LocalizedText = { ja: found.meaningJa, zh: found.meaningZh };
    return {
      name,
      meaning: meanings[locale],
      illustration: toIllustration(found),
      phrasals: phrasals.map((p) => toPublicVerb(p, locale)),
    };
  }

  /** 動詞と副詞/前置詞それぞれの意味。登録していない語は null */
  async getWordMeanings(verb: string, particle: string): Promise<{ verb: string | null; particle: string | null }> {
    const [foundVerb, foundParticle] = await Promise.all([
      prisma.verb.findUnique({ where: { name: verb }, select: { meaningJa: true } }),
      // forward to のような2語の形は、先頭の語の意味を使う
      prisma.particle.findUnique({ where: { name: particle.split(' ')[0] }, select: { meaningJa: true } }),
    ]);
    return { verb: foundVerb?.meaningJa ?? null, particle: foundParticle?.meaningJa ?? null };
  }

  async hasHub(kind: HubKind, name: string): Promise<boolean> {
    const where = { where: { name } };
    return (await (kind === 'verbs' ? prisma.verb.count(where) : prisma.particle.count(where))) > 0;
  }

  /** 動詞・副詞/前置詞のページのURLを作るための一覧（sitemap用） */
  listHubs(kind: HubKind) {
    const query = { select: { name: true, createdAt: true }, orderBy: { name: 'asc' } } as const;
    return kind === 'verbs' ? prisma.verb.findMany(query) : prisma.particle.findMany(query);
  }

  /** 全句動詞の詳細ページのURLを作るための一覧（sitemap用） */
  async listForSitemap() {
    return prisma.phrasalVerb.findMany({
      select: { verb: true, particle: true, createdAt: true },
      orderBy: [{ verb: 'asc' }, { particle: 'asc' }],
    });
  }

  /**
   * 詳細ページの「似た句動詞」。副詞/前置詞が同じで動詞が違うもの・動詞が同じで副詞/前置詞が違うものを、それぞれ最大 limit 件返す。
   * 並び順は、全ユーザーの「覚えた」が多い順、同数なら登録の早い順。
   * userId を渡すと、その人が「覚えた」にしたものを除く。
   */
  async getDetailRelated(
    base: { id: string; verb: string; particle: string },
    locale: Locale,
    userId: string | null,
    limit = RELATED_LIMIT
  ): Promise<DetailRelated> {
    const excludeMemorized: Prisma.PhrasalVerbWhereInput = userId
      ? { userPhraseStatuses: { none: { userId, status: LearningStatus.MEMORIZED } } }
      : {};
    const find = (where: Prisma.PhrasalVerbWhereInput) =>
      prisma.phrasalVerb.findMany({
        where: { ...where, ...excludeMemorized, id: { not: base.id } },
        include: {
          ...VERB_INCLUDE,
          _count: {
            select: { userPhraseStatuses: { where: { status: LearningStatus.MEMORIZED } } },
          },
        },
      });
    const [sameParticle, sameVerb] = await Promise.all([
      find({ particle: base.particle, verb: { not: base.verb } }),
      find({ verb: base.verb, particle: { not: base.particle } }),
    ]);
    const pick = (verbs: typeof sameParticle) =>
      rankByMemorized(verbs, (v) => v._count.userPhraseStatuses)
        .slice(0, limit)
        .map((v) => toPublicVerb(v, locale));
    const rest = (verbs: typeof sameParticle) => Math.max(verbs.length - limit, 0);
    return {
      sameParticle: pick(sameParticle),
      sameVerb: pick(sameVerb),
      sameParticleRest: rest(sameParticle),
      sameVerbRest: rest(sameVerb),
    };
  }

  /** クイズ用。条件に合う句動詞を全件返す（ランダムに1件選ぶのは呼び出し側） */
  async findForQuiz(where: Prisma.PhrasalVerbWhereInput) {
    return prisma.phrasalVerb.findMany({ where, include: VERB_INCLUDE });
  }
}
