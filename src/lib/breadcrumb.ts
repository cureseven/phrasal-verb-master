import { SITE_URL } from '@/lib/site';

export interface Crumb {
  name: string;
  /** サイト内のパス（/ja/list など） */
  path: string;
}

/** 検索結果にパンくずを出すための構造化データ。上の階層から順に渡す */
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: `${SITE_URL}${crumb.path}`,
    })),
  };
}
