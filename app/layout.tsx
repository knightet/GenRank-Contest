import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DataNotice } from "./_components/DataNotice";
import { Offline } from "./_components/Offline";
import { SiteNav } from "./_components/SiteNav";
import { today } from "@/lib/check/dates";
import { SITE_URL } from "@/lib/site";
import { weeksNow } from "@/lib/genrank/live";
import { loadStatus } from "@/lib/tires/store";
import { Black_Han_Sans } from "next/font/google";
import { readFileSync } from "node:fs";
import path from "node:path";
import "./globals.css";
import "./widths.css";

/** 색, 글꼴, 본문 틀은 첫 HTML 안에 넣는다. 스타일 파일을 못 받아도 바탕과 글자가 맞게 나온다. 주석은 빼고 보낸다. */
const FIRST_PAINT = readFileSync(path.join(process.cwd(), "app", "first-paint.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").trim();

/** 도로 바닥 글씨처럼 굵은 글꼴. 큰 제목과 mm 숫자에만 쓴다. */
const road = Black_Han_Sans({ weight: "400", variable: "--road", preload: false, display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "카드 두 장, 겨울 타이어 | 내 타이어 홈 깊이 재기", template: "%s | 카드 두 장, 겨울 타이어" },
  description: "카드 두 장으로 네 바퀴의 홈 깊이를 재고, 교체할 때인지와 가까운 타이어 가게를 확인합니다.",
  openGraph: { type: "website", locale: "ko_KR", siteName: "카드 두 장, 겨울 타이어" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f3f2ed" }, { media: "(prefers-color-scheme: dark)", color: "#17191b" }] };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const status = loadStatus();
  const failure = status && !status.ok ? { date: today(new Date(status.checkedAt)), reason: status.reason } : null;
  return (
    <html lang="ko" className={road.variable}>
      <head>
        <style id="first-paint" dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body>
        <SiteNav />
        <Offline />
        <DataNotice latest={(await weeksNow()).weeks[0]?.week ?? null} failure={failure} />
        {children}
      </body>
    </html>
  );
}
