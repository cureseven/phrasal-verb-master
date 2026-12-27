import Link from 'next/link';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Locale } from '@/i18n/config';
import { remarkLinkPhrasalVerbs, type LinkableVerb } from '@/lib/linkPhrasalVerbs';

const LINK_CLASS = 'text-indigo-600 underline underline-offset-2';

// 本文の見た目。ページの見出し（h1）はタイトルに使うので、本文の # は h2 にそろえる。
const components: Components = {
  h1: ({ children }) => <h2 className="mt-8 text-xl font-bold text-gray-900">{children}</h2>,
  h2: ({ children }) => <h2 className="mt-8 text-xl font-bold text-gray-900">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-6 text-lg font-bold text-gray-900">{children}</h3>,
  p: ({ children }) => <p className="mt-4 leading-8">{children}</p>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-1 pl-6 leading-8">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="mt-4 list-decimal space-y-1 pl-6 leading-8">
      {children}
    </ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mt-4 border-l-4 border-gray-200 pl-4 text-gray-500">{children}</blockquote>
  ),
  hr: () => <hr className="mt-8 border-gray-200" />,
  pre: ({ children }) => (
    <pre className="mt-4 overflow-x-auto rounded-lg bg-gray-100 p-4 text-sm">{children}</pre>
  ),
  // 画像は追加するときに縮小してあり、大きさも事前には分からないので、そのまま表示する
  img: ({ src, alt = '' }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" className="mx-auto h-auto max-w-full rounded-xl" />
  ),
  code: ({ children }) => <code className="rounded bg-gray-100 px-1 font-mono text-[0.9em]">{children}</code>,
  table: ({ children }) => (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-gray-200 px-3 py-2 text-left">{children}</th>,
  td: ({ children }) => <td className="border border-gray-200 px-3 py-2">{children}</td>,
  // サイト内のリンク（句動詞の詳細ページなど）は画面を読み直さずに移る
  a: ({ children, href = '' }) =>
    href.startsWith('/') && !href.startsWith('//') ? (
      <Link href={href} className={LINK_CLASS}>
        {children}
      </Link>
    ) : (
      <a href={href} rel="noopener noreferrer" className={LINK_CLASS}>
        {children}
      </a>
    ),
};

interface MarkdownBodyProps {
  body: string;
  /** 本文中のこの句動詞を、詳細ページへのリンクにする */
  verbs: LinkableVerb[];
  locale: Locale;
}

/** Markdown を表示する。本文に書いた生のHTMLは表示しない */
export function MarkdownBody({ body, verbs, locale }: MarkdownBodyProps) {
  return (
    <div className="text-gray-800 [&>*:first-child]:mt-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, [remarkLinkPhrasalVerbs, { verbs, locale }]]}
        components={components}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}
