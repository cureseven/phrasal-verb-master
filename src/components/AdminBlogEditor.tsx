'use client';

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminShare } from '@/components/AdminShare';
import { MarkdownBody } from '@/components/MarkdownBody';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { apiFetch, ApiError } from '@/lib/api';
import {
  BLOG_CATEGORIES,
  MAX_BLOG_BODY_LENGTH,
  MAX_BLOG_SLUG_LENGTH,
  MAX_BLOG_TITLE_LENGTH,
  type BlogCategory,
} from '@/lib/blog';
import type { LinkableVerb } from '@/lib/linkPhrasalVerbs';
import { shrinkImage } from '@/lib/shrinkImage';
import { AdminBlogPost } from '@/types/admin';

const INPUT_CLASS = 'rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-50 disabled:text-gray-500';

const CATEGORY_LABELS: Record<BlogCategory, string> = { blog: 'Blog', release: 'Release notes' };

/** 記事の作成と編集。post が無ければ新規作成 */
export function AdminBlogEditor({ post }: { post?: AdminBlogPost }) {
  const router = useRouter();
  const [saved, setSaved] = useState(post);
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [category, setCategory] = useState<BlogCategory>(post?.category ?? 'blog');
  const [preview, setPreview] = useState(false);
  const [verbs, setVerbs] = useState<LinkableVerb[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  // 公開した直後は、X の投稿文をすぐ作る。新規作成から公開したときは、移った先のURLの印で分かる
  const [justPublished, setJustPublished] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('published')
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isPublished = saved?.isPublished ?? false;
  const slugLocked = Boolean(saved?.publishedAt);

  // プレビューでも、公開ページと同じように句動詞をリンクにする
  useEffect(() => {
    apiFetch<LinkableVerb[]>('/api/verbs')
      .then(setVerbs)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : 'Couldn\'t load phrasal verbs, so the preview has no links.')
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
      console.error('Failed to add the image:', err);
      setError(err instanceof ApiError ? err.message : 'Couldn\'t read the image. Try another one.');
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
        body: JSON.stringify({ title, slug, body, category, isPublished: publish }),
      });
      if (!saved) {
        router.replace(`/blog/${result.id}${publish ? '?published' : ''}`);
        return;
      }
      if (publish && !isPublished) setJustPublished(true);
      setSaved(result);
      setNotice(publish ? 'Saved and published.' : 'Saved as a draft.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save.');
    }
    setBusy(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void save(isPublished);
  };

  const handleDelete = async () => {
    if (!saved || !confirm(`Delete "${saved.title}"? This can't be undone.`)) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await apiFetch(`/api/admin/blog/${saved.id}`, { method: 'DELETE' });
      router.push('/blog');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete.');
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-gray-500">
          Status: <span className="font-semibold text-gray-900">{isPublished ? 'Published' : 'Draft'}</span>
          {isPublished && saved && (
            <span className="ml-2 text-gray-400">Public page: /ja/blog/{saved.slug}</span>
          )}
        </p>
        {isPublished && saved && (
          <AdminShare postId={saved.id} slug={saved.slug} category={saved.category} justPublished={justPublished} />
        )}
      </div>

      <label className="flex flex-col gap-1 text-sm text-gray-700">
        Type
        <select
          value={category}
          onChange={(e) => setCategory(BLOG_CATEGORIES.find((c) => c === e.target.value) ?? 'blog')}
          className={INPUT_CLASS}
        >
          {BLOG_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm text-gray-700">
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_BLOG_TITLE_LENGTH}
          required
          className={INPUT_CLASS}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm text-gray-700">
        URL (the part after /ja/blog/)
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
          Lowercase letters, numbers and hyphens. Cannot be changed once published.
        </span>
      </label>

      <div className="flex flex-col gap-1 text-sm text-gray-700">
        <div className="flex items-center justify-between">
          <span>Body (Markdown)</span>
          <div className="flex gap-4">
            {!preview && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="text-indigo-600 hover:underline disabled:opacity-50"
              >
                {uploading ? 'Adding…' : 'Add image'}
              </button>
            )}
            <button type="button" onClick={() => setPreview((v) => !v)} className="text-indigo-600 hover:underline">
              {preview ? 'Back to editing' : 'Preview'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImage}
            aria-label="Image to add"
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
            aria-label="Body"
            className={`${INPUT_CLASS} min-h-96 font-mono text-sm leading-6`}
          />
        )}
        <span className="text-xs text-gray-400">
          Use ## for headings. The first use of each registered phrasal verb links to its page automatically (check the preview).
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
          {isPublished ? 'Save changes' : 'Save draft'}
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
          {isPublished ? 'Unpublish' : 'Publish'}
        </button>
      </div>

      {saved && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="w-full rounded-xl border-2 border-red-400 bg-white py-3 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          Delete this post
        </button>
      )}
    </form>
  );
}
