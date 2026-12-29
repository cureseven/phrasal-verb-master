/** 読まれた回数を数えるページの種類。verb は /verbs/get、particle は /particles/up、phrasal は /verbs/get-up */
export const PAGE_KINDS = ['verb', 'particle', 'phrasal'] as const;

export type PageKind = (typeof PAGE_KINDS)[number];

export const isPageKind = (value: unknown): value is PageKind => PAGE_KINDS.some((kind) => kind === value);
