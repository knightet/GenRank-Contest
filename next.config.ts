import type { NextConfig } from "next";

const config: NextConfig = {
  // 심사 규칙과 헷갈리지 않게 AI용 안내 파일(AGENTS.md)을 자동으로 만들지 않는다.
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: import.meta.dirname },
};

export default config;
