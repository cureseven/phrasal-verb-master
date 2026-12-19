import type { Locale } from '@/i18n/config';

export type PrivacySection = {
  heading: string;
  paragraphs?: string[];
  items?: string[];
  links?: { label: string; url: string }[];
};

export type PrivacyPolicy = {
  title: string;
  intro: string;
  sections: PrivacySection[];
  contactHeading: string;
  contactBody: string;
  contactLinkLabel: string;
  contactPending: string;
  established: string;
};

const GA_POLICY_URL = 'https://policies.google.com/technologies/partner-sites';
const GA_OPTOUT_URL = 'https://tools.google.com/dlpage/gaoptout';
const ADS_POLICY_URL = 'https://policies.google.com/technologies/ads';
const ADS_SETTINGS_URL = 'https://myadcenter.google.com/';
const ADS_OPTOUT_URL = 'https://optout.aboutads.info/';

// プライバシーポリシーの本文。扱うデータや使う外部サービスを変えたら、ここも合わせて直す。
const ja: PrivacyPolicy = {
  title: 'プライバシーポリシー',
  intro:
    'Phrasal Verb Master（以下「本サービス」）の運営者 cureseven（以下「運営者」）は、本サービスの利用者の情報を、次のとおり取り扱います。',
  sections: [
    {
      heading: '1. 取得する情報',
      items: [
        'アカウント登録・設定で入力された情報：メールアドレス、パスワード、ユーザー名（設定した場合）。パスワードは元に戻せない形（ハッシュ値）で保存し、運営者も元のパスワードを知ることはできません。',
        '学習の記録：句動詞ごとの「覚えた／覚えてない」の状態と、その更新日時。',
        'アクセス情報：閲覧したページ、参照元、端末やブラウザの種類、おおまかな地域など。Googleアナリティクスによって収集されます。',
        '広告の表示に関する情報：広告の表示回数やクリック、閲覧しているページなど。Google AdSenseがCookieなどを使って収集します。',
      ],
    },
    {
      heading: '2. 利用目的',
      items: [
        'ログイン状態の維持と、学習の記録の保存・表示のため',
        '不正な利用の防止と、お問い合わせへの対応のため',
        '利用状況を把握し、本サービスを改善するため',
      ],
    },
    {
      heading: '3. Cookieなどの利用',
      paragraphs: ['本サービスでは、次のCookieを使います。'],
      items: [
        'ログイン用のCookie：ログインした状態を保つために使います。ログアウトすると削除されます。',
        '表示言語のCookie：選んだ表示言語（日本語・中国語）を覚えておくために使います。',
        'Googleアナリティクスが使うCookie：アクセス状況の分析に使います（「4. Googleアナリティクス」を参照してください）。',
        'Google AdSenseが使うCookie：広告の表示と、表示回数などの集計に使います（「5. 広告（Google AdSense）」を参照してください）。',
      ],
    },
    {
      heading: '4. Googleアナリティクス',
      paragraphs: [
        '本サービスは、利用状況を把握するためにGoogle LLCの「Googleアナリティクス」を使っています。Googleアナリティクスは、Cookieを使ってアクセス情報を収集します。このとき、氏名やメールアドレスなど、個人を直接特定する情報は送りません。',
        '収集されたデータはGoogleのプライバシーポリシーに基づいて管理されます。ブラウザのアドオンを使うと、Googleアナリティクスによる収集を止めることができます。',
      ],
      links: [
        { label: 'Googleによるデータの使用について', url: GA_POLICY_URL },
        { label: 'Googleアナリティクス オプトアウト アドオン', url: GA_OPTOUT_URL },
      ],
    },
    {
      heading: '5. 広告（Google AdSense）',
      paragraphs: [
        '本サービスは、Google LLCの広告配信サービス「Google AdSense」を使って、画面の上部または下部に広告を表示しています。動画の広告や、画面全体をおおう広告は表示しない設定にしています。',
        'Googleなどの第三者の配信事業者は、Cookieを使って、利用者が本サービスや他のウェブサイトを訪れたときの情報をもとに、利用者の興味に合わせた広告を表示することがあります。このとき、氏名やメールアドレスなど、個人を直接特定する情報は送りません。',
        '興味に合わせた広告（パーソナライズ広告）は、Googleの広告設定で無効にできます。また、aboutads.info のページから、第三者の配信事業者によるCookieの利用を止めることもできます。',
      ],
      links: [
        { label: 'Googleの広告におけるCookieの使用について', url: ADS_POLICY_URL },
        { label: 'Googleの広告設定（マイ アド センター）', url: ADS_SETTINGS_URL },
        { label: 'aboutads.info のオプトアウト', url: ADS_OPTOUT_URL },
      ],
    },
    {
      heading: '6. 第三者への提供と外部サービス',
      paragraphs: [
        '法令に基づく場合を除き、利用者の同意なく個人情報を第三者に提供することはありません。ただし、本サービスの運営に必要な範囲で、次の外部サービスに情報の保存・処理を任せています。',
      ],
      items: [
        'Vercel Inc.（アメリカ）：本サービスの配信とサーバーでの処理',
        'Supabase Inc.（データはカナダのデータセンターに保存）：データベース',
        'Google LLC（アメリカ）：アクセス解析（Googleアナリティクス）と広告の配信（Google AdSense）',
      ],
    },
    {
      heading: '7. 保存期間と削除',
      paragraphs: [
        'アカウントの情報と学習の記録は、利用者がアカウントを削除するまで保存します。アカウントは「アカウント設定」画面から削除でき、削除すると学習の記録も含めてすべて消去されます。Googleアナリティクスのデータは、Googleのサービス上で最長14か月保存されます。',
      ],
    },
    {
      heading: '8. 安全管理',
      paragraphs: [
        '通信の暗号化（HTTPS）、パスワードのハッシュ化、管理機能へのアクセス制限などにより、情報の漏えいや不正なアクセスを防ぐよう努めます。',
      ],
    },
    {
      heading: '9. 開示・訂正・削除などのご請求',
      paragraphs: [
        '自分の情報の開示・訂正・利用停止・削除を希望する場合は、下記のお問い合わせ先からご連絡ください。本人であることを確認したうえで、対応します。',
      ],
    },
    {
      heading: '10. このポリシーの変更',
      paragraphs: [
        '必要に応じて、このポリシーの内容を変更することがあります。変更後の内容は、このページに掲載した時点から適用します。',
      ],
    },
  ],
  contactHeading: '11. お問い合わせ',
  contactBody: 'このポリシーや情報の取り扱いについてのお問い合わせは、次のフォームからお願いします。',
  contactLinkLabel: 'お問い合わせフォーム',
  contactPending: 'お問い合わせフォームは準備中です。',
  established: '制定日：2026年12月10日（2026年12月18日改定）',
};

const zh: PrivacyPolicy = {
  title: '隐私政策',
  intro:
    'Phrasal Verb Master（以下简称“本服务”）的运营者 cureseven（以下简称“运营者”）将按照以下方式处理本服务用户的信息。',
  sections: [
    {
      heading: '1. 收集的信息',
      items: [
        '注册和设置账号时填写的信息：电子邮箱、密码、用户名（如已设置）。密码以不可还原的形式（哈希值）保存，运营者也无法得知原始密码。',
        '学习记录：每个短语动词“已记住／未记住”的状态及其更新时间。',
        '访问信息：浏览的页面、来源、设备和浏览器类型、大致地区等。这些信息由 Google Analytics 收集。',
        '与广告展示相关的信息：广告的展示次数、点击、正在浏览的页面等。这些信息由 Google AdSense 通过 Cookie 等收集。',
      ],
    },
    {
      heading: '2. 使用目的',
      items: [
        '保持登录状态，以及保存和显示学习记录',
        '防止不正当使用，以及回复咨询',
        '了解使用情况，以改进本服务',
      ],
    },
    {
      heading: '3. Cookie 等的使用',
      paragraphs: ['本服务使用以下 Cookie。'],
      items: [
        '登录用 Cookie：用于保持登录状态。退出登录后会被删除。',
        '显示语言 Cookie：用于记住您选择的显示语言（日语・中文）。',
        'Google Analytics 使用的 Cookie：用于分析访问情况（详见“4. Google Analytics”）。',
        'Google AdSense 使用的 Cookie：用于展示广告及统计展示次数等（详见“5. 广告（Google AdSense）”）。',
      ],
    },
    {
      heading: '4. Google Analytics',
      paragraphs: [
        '为了解使用情况，本服务使用 Google LLC 提供的“Google Analytics”。Google Analytics 通过 Cookie 收集访问信息。此时不会发送姓名、电子邮箱等可直接识别个人身份的信息。',
        '收集的数据将根据 Google 的隐私政策进行管理。使用浏览器插件可以停止 Google Analytics 的数据收集。',
      ],
      links: [
        { label: 'Google 如何使用数据', url: GA_POLICY_URL },
        { label: 'Google Analytics 停用浏览器插件', url: GA_OPTOUT_URL },
      ],
    },
    {
      heading: '5. 广告（Google AdSense）',
      paragraphs: [
        '本服务使用 Google LLC 的广告投放服务“Google AdSense”，在页面的顶部或底部展示广告。我们已设置为不展示视频广告和覆盖整个页面的广告。',
        'Google 等第三方广告投放商可能会使用 Cookie，根据用户访问本服务及其他网站时的信息，展示符合用户兴趣的广告。此时不会发送姓名、电子邮箱等可直接识别个人身份的信息。',
        '您可以在 Google 的广告设置中停用个性化广告，也可以通过 aboutads.info 的页面停止第三方广告投放商使用 Cookie。',
      ],
      links: [
        { label: 'Google 在广告中如何使用 Cookie', url: ADS_POLICY_URL },
        { label: 'Google 广告设置（我的广告中心）', url: ADS_SETTINGS_URL },
        { label: 'aboutads.info 停用', url: ADS_OPTOUT_URL },
      ],
    },
    {
      heading: '6. 向第三方提供及外部服务',
      paragraphs: [
        '除法律规定的情况外，未经用户同意，不会向第三方提供个人信息。但在运营本服务所需的范围内，我们委托以下外部服务保存和处理信息。',
      ],
      items: [
        'Vercel Inc.（美国）：本服务的分发和服务器处理',
        'Supabase Inc.（数据保存在加拿大的数据中心）：数据库',
        'Google LLC（美国）：访问分析（Google Analytics）及广告投放（Google AdSense）',
      ],
    },
    {
      heading: '7. 保存期限与删除',
      paragraphs: [
        '账号信息和学习记录将保存至用户删除账号为止。您可以在“账号设置”页面删除账号，删除后包括学习记录在内的所有数据都会被清除。Google Analytics 的数据在 Google 的服务中最多保存 14 个月。',
      ],
    },
    {
      heading: '8. 安全管理',
      paragraphs: [
        '我们通过通信加密（HTTPS）、密码哈希化、限制管理功能的访问等措施，努力防止信息泄露和未经授权的访问。',
      ],
    },
    {
      heading: '9. 查阅、更正、删除等请求',
      paragraphs: [
        '如需查阅、更正、停止使用或删除您的信息，请通过下方的联系方式与我们联系。确认是本人后，我们将进行处理。',
      ],
    },
    {
      heading: '10. 本政策的变更',
      paragraphs: ['我们可能会根据需要变更本政策的内容。变更后的内容自刊登在本页面时起生效。'],
    },
  ],
  contactHeading: '11. 联系我们',
  contactBody: '关于本政策或信息处理的咨询，请通过以下表单联系我们。',
  contactLinkLabel: '咨询表单',
  contactPending: '咨询表单正在准备中。',
  established: '制定日期：2026年12月10日（2026年12月18日修订）',
};

const policies: Record<Locale, PrivacyPolicy> = { ja, zh };

export function getPrivacyPolicy(locale: Locale): PrivacyPolicy {
  return policies[locale];
}
