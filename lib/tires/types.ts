/** 한 AI 서비스가 한 주에 한 질문에 준 답변에서 센 것. 답변 전체는 저장하지 않고, 교체 기준과 7도를 말한 문장만 하나씩 근거로 남긴다. */
export type AnswerRecord = {
  serviceId: string;
  service: string;
  /** 홈 깊이나 마모 한계를 말했나 */
  criteria: boolean;
  /** 동전이나 깊이 게이지로 재는 방법을 말했나 */
  method: boolean;
  /** 기준은 없이 마모 상태를 확인하라고만 말한 것도 포함해, 마모를 확인하라고 말했나 */
  wear: boolean;
  pressure: boolean;
  /** 교체하라고 말한 홈 깊이(mm). 숫자로 말하지 않았으면 null */
  replaceMm: number | null;
  /** 홈이 새 타이어의 절반 이하로 닳으면 교체하라고 말했나 */
  replaceHalf: boolean;
  /** 교체 기준을 말한 문장. 기준이 없으면 null */
  quote: string | null;
  /** 겨울 타이어로 바꿀 기온(7도)을 말했나 */
  temperature: boolean;
  /** 7도를 말한 문장. 말하지 않았으면 null */
  temperatureQuote: string | null;
  /** 답변이 이름을 부른 곳 */
  names: string[];
};

export type QuestionRecord = {
  slug: string;
  text: string;
  answers: AnswerRecord[];
  /** 이름 → GenRank.com 브랜드 페이지의 slug */
  brands: Record<string, string>;
};

export type WeekFile = {
  /** 측정 주가 시작하는 일요일 (YYYY-MM-DD) */
  week: string;
  collectedAt: string;
  source: "GenRank.com";
  /** 이 파일을 만들 때 부른 GenRank.com API 경로 */
  api?: string[];
  questions: QuestionRecord[];
};

/** 한 지역의 가게 질문에 AI들이 부른 이름 */
export type ShopAnswers = {
  answers: { service: string; names: string[] }[];
  brands: Record<string, string>;
};

/** data/regions/<측정 주>.json. 그 주에 측정하지 않은 지역은 없다. */
export type RegionFile = { week: string; collectedAt: string; source: "GenRank.com"; api?: string[]; regions: Record<string, ShopAnswers> };

/** 한 지역의 한 주 */
export type ShopWeek = ShopAnswers & { week: string };
