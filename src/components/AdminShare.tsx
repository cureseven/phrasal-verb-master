'use client';

import { useState } from 'react';
import { AdminXShare } from '@/components/AdminXShare';
import { SnsIcon } from '@/components/SnsIcon';

/**
 * 公開した記事の SNS 投稿。小さなマークを押すと開く。
 * 閉じても中身は残す（作った文が消えないように）。justPublished のときは開いて文を作る
 */
export function AdminShare({ postId, justPublished }: { postId: string; justPublished: boolean }) {
  const [open, setOpen] = useState(justPublished);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Post on X"
        aria-expanded={open}
        title="Post on X"
        className={`flex h-8 w-8 items-center justify-center rounded-full border ${
          open ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-500 hover:text-gray-900'
        }`}
      >
        <SnsIcon name="X" className="h-4 w-4" />
      </button>
      <div className={open ? 'absolute top-full right-0 z-20 mt-2 w-96 max-w-[80vw]' : 'hidden'}>
        <AdminXShare postId={postId} autoWrite={justPublished} />
      </div>
    </div>
  );
}
