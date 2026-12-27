/** RSS 2.0 のフィードを組み立てる */

export interface RssItem {
  title: string;
  url: string;
  description: string;
  publishedAt: Date;
}

export interface RssChannel {
  title: string;
  description: string;
  /** フィードで紹介するページ */
  url: string;
  /** フィード自体のURL */
  feedUrl: string;
  language: string;
  items: readonly RssItem[];
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

/** XMLに入れられる形にする。タブと改行以外の制御文字は、XMLでは書けないので落とす */
const escapeXml = (text: string): string =>
  text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"']/g, (char) => ENTITIES[char]);

const itemXml = (item: RssItem): string => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.url)}</link>
      <guid isPermaLink="true">${escapeXml(item.url)}</guid>
      <pubDate>${item.publishedAt.toUTCString()}</pubDate>
      <description>${escapeXml(item.description)}</description>
    </item>
`;

export function buildRss(channel: RssChannel): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(channel.title)}</title>
    <link>${escapeXml(channel.url)}</link>
    <description>${escapeXml(channel.description)}</description>
    <language>${escapeXml(channel.language)}</language>
    <atom:link href="${escapeXml(channel.feedUrl)}" rel="self" type="application/rss+xml" />
${channel.items.map(itemXml).join('')}  </channel>
</rss>
`;
}
