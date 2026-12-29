import jwt from 'jsonwebtoken';
import { isLocale } from '@/i18n/config';
import { firstImageUrl } from '@/lib/blog';
import type { PageKind } from '@/lib/pageKind';
import { isVerbName } from '@/lib/verbSlug';
import { HttpError } from '@/server/http';
import { prisma } from '@/server/lib/prisma';
import type { AdminViewAnalytics } from '@/types/admin';

// Googleアナリティクス（GA4）の Data API から、ページが表示された回数を読む。
// 認証は、そのプロパティを閲覧できるサービスアカウントの鍵で行う。

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const DATA_API_URL = 'https://analyticsdata.googleapis.com/v1beta/properties';
const SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';
/** グラフは直近1年（週の初めから52週）なので、少し余裕を持って読む */
const HISTORY_DAYS = 372;
/** 1回で読む行の上限（Data API の最大値） */
const ROW_LIMIT = 250000;
const TIMEOUT_MS = 15000;
/** 数えるページ: 記事・動詞と句動詞・副詞/前置詞 */
const PATH_PATTERN = '/(ja|zh)/(blog|verbs|particles)/[a-z0-9-]+';

export interface GaRow {
  /** YYYYMMDD（プロパティの時間帯） */
  date: string;
  path: string;
  count: number;
}

interface PublishedPost {
  id: string;
  title: string;
  locale: string;
  slug: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** 画面は管理者だけが見るので、何を直せばよいかをそのまま返す（鍵の中身は含めない） */
const gaError = (message: string) => new HttpError(message, 500);

function readCredentials() {
  const propertyId = process.env.GA_PROPERTY_ID;
  const streamId = process.env.GA_STREAM_ID;
  const rawKey = process.env.GA_SERVICE_ACCOUNT_KEY;
  if (!propertyId || !streamId || !rawKey) {
    throw gaError('Google Analytics is not connected yet. Set GA_PROPERTY_ID, GA_STREAM_ID and GA_SERVICE_ACCOUNT_KEY.');
  }
  let key: unknown;
  try {
    key = JSON.parse(rawKey);
  } catch {
    throw gaError('GA_SERVICE_ACCOUNT_KEY is not valid JSON. Paste the whole key file.');
  }
  if (!isRecord(key) || typeof key.client_email !== 'string' || typeof key.private_key !== 'string') {
    throw gaError('GA_SERVICE_ACCOUNT_KEY has no client_email or private_key.');
  }
  return { propertyId, streamId, clientEmail: key.client_email, privateKey: key.private_key };
}

async function postToGoogle(url: string, init: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(url, { ...init, method: 'POST', signal: AbortSignal.timeout(TIMEOUT_MS) });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok || !isRecord(body)) {
    const error = isRecord(body) ? body.error : null;
    const reason = isRecord(error) ? error.message : isRecord(body) ? body.error_description : null;
    console.error('Google Analytics request failed:', res.status, reason);
    throw gaError(`Google Analytics returned ${res.status}${typeof reason === 'string' ? `: ${reason}` : ''}`);
  }
  return body;
}

async function fetchAccessToken(clientEmail: string, privateKey: string): Promise<string> {
  const assertion = jwt.sign({ scope: SCOPE }, privateKey, {
    algorithm: 'RS256',
    issuer: clientEmail,
    audience: TOKEN_URL,
    expiresIn: '10m',
  });
  const body = await postToGoogle(TOKEN_URL, {
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (typeof body.access_token !== 'string') {
    throw gaError('Google did not return an access token.');
  }
  return body.access_token;
}

/** 応答の行の、n 番目の次元や指標の値 */
function cell(row: unknown, field: 'dimensionValues' | 'metricValues', index: number): string {
  const values = isRecord(row) ? row[field] : null;
  const value: unknown = Array.isArray(values) ? values[index] : null;
  return isRecord(value) && typeof value.value === 'string' ? value.value : '';
}

async function fetchPageViews(): Promise<{ rows: GaRow[]; timeZone: string }> {
  const { propertyId, streamId, clientEmail, privateKey } = readCredentials();
  const token = await fetchAccessToken(clientEmail, privateKey);
  const report = await postToGoogle(`${DATA_API_URL}/${encodeURIComponent(propertyId)}:runReport`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dateRanges: [{ startDate: `${HISTORY_DAYS}daysAgo`, endDate: 'today' }],
      dimensions: [{ name: 'date' }, { name: 'pagePath' }],
      metrics: [{ name: 'screenPageViews' }],
      // プロパティは他のサイトと共用なので、このサイトのデータストリームだけに絞る
      dimensionFilter: {
        andGroup: {
          expressions: [
            { filter: { fieldName: 'streamId', stringFilter: { matchType: 'EXACT', value: streamId } } },
            { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'FULL_REGEXP', value: PATH_PATTERN } } },
          ],
        },
      },
      limit: ROW_LIMIT,
    }),
  });
  if (typeof report.rowCount === 'number' && report.rowCount > ROW_LIMIT) {
    console.warn(`Google Analytics has ${report.rowCount} rows, only ${ROW_LIMIT} were read`);
  }
  const rows = Array.isArray(report.rows) ? report.rows : [];
  const timeZone = isRecord(report.metadata) && typeof report.metadata.timeZone === 'string' ? report.metadata.timeZone : 'Asia/Tokyo';
  return {
    timeZone,
    rows: rows.map((row) => ({
      date: cell(row, 'dimensionValues', 0),
      path: cell(row, 'dimensionValues', 1),
      count: Number(cell(row, 'metricValues', 0)) || 0,
    })),
  };
}

function pageKind(section: string, slug: string): PageKind | null {
  if (section === 'particles') return 'particle';
  if (section === 'verbs') return isVerbName(slug) ? 'verb' : 'phrasal';
  return null;
}

/** パスと日ごとの行を、記事ごと・ページごとの日ごとの回数にまとめる */
export function toViewRows(rows: GaRow[], posts: PublishedPost[]): Pick<AdminViewAnalytics, 'views' | 'pageViews'> {
  const postIds = new Map(posts.map((post) => [`${post.locale}/${post.slug}`, post.id]));
  const views = new Map<string, AdminViewAnalytics['views'][number]>();
  const pageViews = new Map<string, AdminViewAnalytics['pageViews'][number]>();

  for (const row of rows) {
    const [, locale, section, slug] = row.path.split('/');
    if (!isLocale(locale) || !slug) continue;
    const day = `${row.date.slice(0, 4)}-${row.date.slice(4, 6)}-${row.date.slice(6, 8)}`;
    if (section === 'blog') {
      const postId = postIds.get(`${locale}/${slug}`);
      if (!postId) continue;
      const key = `${postId}/${day}`;
      views.set(key, { postId, day, count: (views.get(key)?.count ?? 0) + row.count });
    } else {
      const kind = pageKind(section, slug);
      if (!kind) continue;
      const key = `${kind}/${slug}/${day}`;
      pageViews.set(key, { kind, slug, day, count: (pageViews.get(key)?.count ?? 0) + row.count });
    }
  }
  return { views: [...views.values()], pageViews: [...pageViews.values()] };
}

export class GaViewService {
  async getAnalytics(): Promise<AdminViewAnalytics> {
    const [posts, { rows, timeZone }] = await Promise.all([
      prisma.blogPost.findMany({
        where: { isPublished: true },
        select: { id: true, title: true, locale: true, slug: true, body: true },
        orderBy: { publishedAt: 'desc' },
      }),
      fetchPageViews(),
    ]);
    // グラフの右端の日は、GA の日付と同じ時間帯で決める
    const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return {
      posts: posts.map(({ id, title, body }) => ({ id, title, thumbnailUrl: firstImageUrl(body) })),
      today,
      ...toViewRows(rows, posts),
    };
  }
}
