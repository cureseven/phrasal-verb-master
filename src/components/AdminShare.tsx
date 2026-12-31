'use client';

import { useState } from 'react';
import { AdminInstagramReel } from '@/components/AdminInstagramReel';
import { AdminXShare } from '@/components/AdminXShare';
import { SnsIcon, type SnsName } from '@/components/SnsIcon';
import type { BlogCategory } from '@/lib/blog';

const LABELS: Record<SnsName, string> = { X: 'Post on X', Instagram: 'Instagram video' };

/**
 * 公開した記事の SNS 投稿。小さなマークを押すと開く。
 * 閉じても中身は残す（作った文や動画が消えないように）。justPublished のときは X を開いて文を作る
 */
export function AdminShare({
  postId,
  slug,
  category,
  justPublished,
}: {
  postId: string;
  slug: string;
  category: BlogCategory;
  justPublished: boolean;
}) {
  const [open, setOpen] = useState<SnsName | null>(justPublished ? 'X' : null);
  // バージョンアップのお知らせは、Instagram には出さない
  const hasReel = category !== 'release';
  const names: SnsName[] = hasReel ? ['X', 'Instagram'] : ['X'];

  return (
    <div className="relative flex gap-2">
      {names.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => setOpen((current) => (current === name ? null : name))}
          aria-label={LABELS[name]}
          aria-expanded={open === name}
          title={LABELS[name]}
          className={`flex h-8 w-8 items-center justify-center rounded-full border ${
            open === name ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-500 hover:text-gray-900'
          }`}
        >
          <SnsIcon name={name} className="h-4 w-4" />
        </button>
      ))}
      <div className="absolute top-full right-0 z-20 mt-2 w-96 max-w-[80vw]">
        <div className={open === 'X' ? undefined : 'hidden'}>
          <AdminXShare postId={postId} autoWrite={justPublished} />
        </div>
        {hasReel && (
          <div className={open === 'Instagram' ? undefined : 'hidden'}>
            <AdminInstagramReel postId={postId} slug={slug} open={open === 'Instagram'} />
          </div>
        )}
      </div>
    </div>
  );
}
