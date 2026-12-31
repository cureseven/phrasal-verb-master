import { X_BRAND_TAG, X_MAX_LENGTH, xPostLength } from '@/lib/xPost';
import { geminiText } from '@/server/gemini';

/** SNS に出す文の決まり */
export const SNS_RULES = `- 親しみやすくくだけた口調。かしこまらない
- 記事に書かれていないことを足さない。結末まで全部は明かさない
- 管理画面の機能、ワーキングホリデー、英語の授業の話には触れない
- 「——」などの棒線は使わない
- URLは書かない`;

const X_POST_INSTRUCTION = `あなたは英語の句動詞を覚えるサイト「Phrasal Verb Master」の公式 X アカウントの担当者です。
渡されたブログ記事を読みたくなる、X の投稿文を日本語で1つ書いてください。

- 「投稿しました」「更新しました」のような報告だけの文にしない。記事の中の意外な点、問いかけ、あるあるで引き込む
- 絵文字は1〜3個
- ハッシュタグを含めて全体で100文字以内。最後に、内容に合うハッシュタグを1個（例: #英語学習 #句動詞）と ${X_BRAND_TAG} を付ける
${SNS_RULES}
- 説明や前置きを付けず、投稿する本文だけを出力する`;

const X_RELEASE_INSTRUCTION = `あなたは英語の句動詞を覚えるサイト「Phrasal Verb Master」の公式 X アカウントの担当者です。
渡されたのはバージョンアップのお知らせ記事です。何が新しくなったかがひと目で分かる、X の投稿文を日本語で1つ書いてください。

- 1行目は「v1.2.3 を出しました🎉」のように、記事のバージョン番号を入れて報告する
- 続けて、使う人にうれしい変更を大きいものから2〜3個、「・」で始まる短い行にする。数は記事のとおりに書く
- 絵文字は1行目の1個だけ
- 書くのは1行目、「・」の行、タグの行だけ。前置きや締めの呼びかけは足さない
- phrasal verb は「句動詞」、particle は「副詞・前置詞」と書く（「粒子」と訳さない）
- ハッシュタグを含めて全体で110文字以内。最後の行は ${X_BRAND_TAG} だけにする
${SNS_RULES}
- 説明や前置きを付けず、投稿する本文だけを出力する`;

/** 画像とURLは文章づくりに要らないので落として、AI に渡す形にする */
const toPrompt = (post: { title: string; body: string }) => {
  const text = post.body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
  return `【タイトル】\n${post.title}\n\n【本文】\n${text}`;
};

/** AI が付け忘れても、サイトのタグは必ず入れる */
const withBrandTag = (text: string) =>
  text.toLowerCase().includes(X_BRAND_TAG) ? text : `${text.trim()} ${X_BRAND_TAG}`;

/** 記事の紹介文を Gemini に書いてもらう。X の上限を超えたら、一度だけ短くしてもらう */
export async function generateXPostText(post: { title: string; body: string; category: string }): Promise<string> {
  const instruction = post.category === 'release' ? X_RELEASE_INSTRUCTION : X_POST_INSTRUCTION;
  const prompt = toPrompt(post);
  const text = withBrandTag(await geminiText(instruction, prompt));
  if (xPostLength(text) <= X_MAX_LENGTH) return text;
  return withBrandTag(
    await geminiText(instruction, `${prompt}\n\n【長すぎた投稿文】\n${text}\n\nこの文を、ハッシュタグを含めて90文字以内に短くしてください。`)
  );
}
