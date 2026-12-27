import { revalidatePath } from 'next/cache';

// 記事のページは作り置きしているので、書き換えたら作り直させる（一覧は毎回作るので対象外）
export function revalidateBlogPost(post: { locale: string; slug: string }): void {
  revalidatePath(`/${post.locale}/blog/${post.slug}`);
  // 句動詞の詳細ページの「この句動詞が出てくる記事」も作り直させる
  revalidatePath('/(site)/[lang]/verbs/[slug]', 'page');
}
