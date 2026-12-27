'use client';

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MarkdownBody } from '@/components/MarkdownBody';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { apiFetch, ApiError } from '@/lib/api';
import { MAX_BLOG_BODY_LENGTH, MAX_BLOG_SLUG_LENGTH, MAX_BLOG_TITLE_LENGTH } from '@/lib/blog';
import type { LinkableVerb } from '@/lib/linkPhrasalVerbs';
import { shrinkImage } from '@/lib/shrinkImage';
import { AdminBlogPost } from '@/types/admin';

const INPUT_CLASS = 'rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-50 disabled:text-gray-500';

/** 記事の作成と編集。post が無ければ新規作成 */
export function AdminBlogEditor({ post }: { post?: AdminBlogPost }) {
  const router = useRouter();
  const [saved, setSaved] = useState(post);
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [preview, setPreview] = useState(false);
  const [verbs, setVerbs] = useState<LinkableVerb[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isPublished = saved?.isPublished ?? false;
  const slugLocked = Boolean(saved?.publishedAt);

  // プレビューでも、公開ページと同じように句動詞をリンクにする
  useEffect(() => {
    apiFetch<LinkableVerb[]>('/api/verbs')
      .then(setVerbs)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : '句動詞の一覧を取得できず、プレビューにリンクが付きません。')
      );
  }, []);

  // 選んだ画像を保存し、本文のカーソルの位置に入れる
  const handleImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const image = await shrinkImage(file);
      const { url } = await apiFetch<{ url: string }>('/api/admin/blog/images', {
        method: 'POST',
        headers: { 'Content-Type': image.type },
        body: image,
      });
      const position = textareaRef.current?.selectionStart;
      setBody((current) => {
        const at = position ?? current.length;
        return `${current.slice(0, at)}\n\n![](${url})\n\n${current.slice(at)}`;
      });
    } catch (err) {
      console.error('画像を追加できませんでした:', err);
      setError(err instanceof ApiError ? err.message : '画像を読み込めませんでした。別の画像で試してください。');
    }
    setUploading(false);
  };

  const save = async (publish: boolean) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await apiFetch<AdminBlogPost>(saved ? `/api/admin/blog/${saved.id}` : '/api/admin/blog', {
        method: saved ? 'PATCH' : 'POST',
        body: JSON.stringify({ title, slug, body, isPublished: publish }),
      });
      if (!saved) {
        router.replace(`/blog/${result.id}`);
        return;
      }
      setSaved(result);
      setNotice(publish ? '公開の内容を保存しました。' : '下書きとして保存しました。');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '保存に失敗しました。');
    }
    setBusy(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void save(isPublished);
  };

  const handleDelete = async () => {
    if (!saved || !confirm(`「${saved.title}」を削除しますか？この操作は取り消せません。`)) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await apiFetch(`/api/admin/blog/${saved.id}`, { method: 'DELETE' });
      router.push('/blog');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '削除に失敗しました。');
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <p className="text-sm text-gray-500">
        状態: <span className="font-semibold text-gray-900">{isPublished ? '公開中' : '下書き'}</span>
        {isPublished && saved && (
          <span className="ml-2 text-gray-400">公開ページ: /ja/blog/{saved.slug}</span>
        )}
      </p>

      <label className="flex flex-col gap-1 text-sm text-gray-700">
        タイトル
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_BLOG_TITLE_LENGTH}
          required
          className={INPUT_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm text-gray-700">
        URL（/ja/blog/ のあとに付く名前）
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
          maxLength={MAX_BLOG_SLUG_LENGTH}
          placeholder="how-to-remember-phrasal-verbs"
          required
          disabled={slugLocked}
          className={INPUT_CLASS}
        />
        <span className="text-xs text-gray-400">
          半角の小文字・数字・ハイフン。一度公開すると変えられません。
        </span>
      </label>

      <div className="flex flex-col gap-1 text-sm text-gray-700">
        <div className="flex items-center justify-between">
          <span>本文（Markdown）</span>
          <div className="flex gap-4">
            {!preview && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="text-indigo-600 hover:underline disabled:opacity-50"
              >
                {uploading ? '追加しています…' : '画像を追加'}
              </button>
            )}
            <button type="button" onClick={() => setPreview((v) => !v)} className="text-indigo-600 hover:underline">
              {preview ? '編集に戻る' : 'プレビュー'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImage}
            aria-label="追加する画像"
            className="hidden"
          />
        </div>
        {preview ? (
          <div className="min-h-96 rounded-lg border border-gray-200 p-4 text-base">
            <MarkdownBody body={body} verbs={verbs} locale={DEFAULT_LOCALE} />
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={MAX_BLOG_BODY_LENGTH}
            required
            aria-label="本文"
            className={`${INPUT_CLASS} min-h-96 font-mono text-sm leading-6`}
          />
        )}
        <span className="text-xs text-gray-400">
          見出しは ## 。登録済みの句動詞は、最初の1回が自動で詳細ページへのリンクになります（プレビューで確認できます）。
        </span>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {notice && <p className="text-sm text-emerald-600">{notice}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-xl border-2 border-gray-900 bg-white py-3 font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50"
        >
          {isPublished ? '変更を保存する' : '下書き保存'}
        </button>
        <button
          type="button"
          onClick={(e) => {
            // 必須の欄が空のときは、ブラウザの入力チェックを出して止める
            if (e.currentTarget.form?.reportValidity() === false) return;
            void save(!isPublished);
          }}
          disabled={busy}
          className="flex-1 rounded-xl bg-gray-900 py-3 font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {isPublished ? '下書きに戻す' : '公開する'}
        </button>
      </div>

      {saved && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="w-full rounded-xl border-2 border-red-400 bg-white py-3 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          この記事を削除する
        </button>
      )}
    </form>
  );
}
