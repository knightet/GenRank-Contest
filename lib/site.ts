export const SITE_URL = "https://gen-rank-contest.vercel.app";

/** 지역 페이지와 그 지역 가게 페이지의 공유 그림. 한 페이지에서 openGraph를 정하면 공통 값이 지워져 함께 적는다. */
export const shareImage = ({ slug, name }: { slug: string; name: string }) => ({
  type: "website" as const,
  locale: "ko_KR",
  siteName: "카드 두 장, 겨울 타이어",
  images: [{ url: `/og/${slug}.png`, width: 1200, height: 630, alt: `AI가 말한 ${name} 타이어 가게` }],
});

/** 질문 페이지의 공유 그림. 질문마다 그 질문을 적은 그림을 public/og/q-{slug}.png에 둔다. */
export const questionShareImage = ({ slug, text }: { slug: string; text: string }) => ({
  type: "website" as const,
  locale: "ko_KR",
  siteName: "카드 두 장, 겨울 타이어",
  images: [{ url: `/og/q-${slug}.png`, width: 1200, height: 630, alt: `AI에게 물은 질문: ${text}` }],
});
