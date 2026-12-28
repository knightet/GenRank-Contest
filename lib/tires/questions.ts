export const DAEJEON_SLUG = "services-auto-tires--daejeon";

/** 세 질문 모두 GenRank 한국 지수에서 매주 측정한다. */
export const QUESTIONS = [
  { slug: "tires-winter-driving-ko", scope: "national" },
  { slug: "auto-tires-best-winter-tires", scope: "national" },
  { slug: DAEJEON_SLUG, scope: "regional" },
] as const;
