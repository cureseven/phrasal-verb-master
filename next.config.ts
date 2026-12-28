import type { NextConfig } from "next";
import { SITE_URL } from "./src/lib/site";

// 全ページ共通のセキュリティヘッダー。
// CSP は Next.js のインラインスクリプトや Google Analytics を壊さないよう、
// 埋め込み・プラグイン・フォーム送信先などスクリプト以外の制限だけをかける。
const contentSecurityPolicy = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// 以前のドメインに来たアクセスは、同じパスのまま今のドメインへ送る
const PREVIOUS_HOST = "phrasalverb.cureseven.tokyo";

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: PREVIOUS_HOST }],
        destination: `${SITE_URL}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
