import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteNav } from "./_components/SiteNav";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "카드 두 장, 겨울 타이어 | 내 타이어 홈 깊이 재기", template: "%s | 카드 두 장, 겨울 타이어" },
  description: "카드 두 장으로 네 바퀴의 홈 깊이를 재고, 교체할 때인지와 대전 타이어 가게를 확인합니다.",
  openGraph: { type: "website", locale: "ko_KR", siteName: "카드 두 장, 겨울 타이어" },
  twitter: { card: "summary_large_image" },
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
