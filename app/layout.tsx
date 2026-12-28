import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteNav } from "./_components/SiteNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "카드 두 장, 겨울 타이어 — 측정 시험 도구",
  description: "카드 두 장으로 타이어 홈 깊이를 재고, 실제 깊이와 비교합니다.",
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
