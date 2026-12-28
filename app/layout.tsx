import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteNav } from "./_components/SiteNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "동전 하나, 겨울 타이어 — 주차장 시험 도구",
  description: "홈에 꽂은 100원 동전 사진으로 타이어 홈 깊이를 재고, 깊이 게이지 값과 비교합니다.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#17191b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
