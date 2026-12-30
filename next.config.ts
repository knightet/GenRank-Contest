import type { NextConfig } from "next";

// 사진과 측정값이 다른 서버로 나가지 못하게 연결과 양식 전송을 이 사이트로 제한한다.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "connect-src 'self'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  // 심사 규칙과 헷갈리지 않게 AI용 안내 파일(AGENTS.md)을 자동으로 만들지 않는다.
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  // 첫 HTML에 넣는 스타일 파일은 서버가 화면을 다시 만들 때도 읽으므로 함께 배포한다.
  outputFileTracingIncludes: { "/*": ["./app/first-paint.css"] },
  turbopack: { root: import.meta.dirname },
  // 처음 공개한 주소로 들어온 사람도 첫 화면으로 보낸다.
  redirects: async () => [
    { source: "/check", destination: "/", permanent: false },
    { source: "/questions/services-auto-tires--daejeon", destination: "/shops/daejeon", permanent: true },
  ],
  headers: async () => [
    // 서비스 워커는 늘 새로 받아야 고친 화면이 바로 반영된다.
    { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: CSP },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};

export default config;
