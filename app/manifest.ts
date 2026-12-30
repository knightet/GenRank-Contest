import type { MetadataRoute } from "next";

/** 홈 화면에 추가하면 주소 표시줄 없이 열린다. 주차장에서 바로 재기 화면으로 간다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "카드 두 장, 겨울 타이어",
    short_name: "타이어 재기",
    description: "카드 두 장으로 네 바퀴의 홈 깊이를 재고, 교체할 때인지와 가까운 타이어 가게를 확인합니다.",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#17191b",
    theme_color: "#17191b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
