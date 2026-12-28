import notShops from "../../data/not-shops.json";
import { DAEJEON_SLUG } from "./questions";
import type { WeekFile } from "./types";

/** GenRank가 점수를 낼 때 보는 기간과 같은 4주 */
export const SHOP_WEEKS = 4;

export type Shop = {
  name: string;
  /** 이 이름을 부른 AI 서비스 (가나다순) */
  services: string[];
  answers: number;
  mapQuery: string;
};

const compact = (s: string) => s.replace(/\s+/g, "").toLowerCase();
const EXCLUDED = new Set([...notShops.apps, ...notShops.chainsWithoutBranch].map(compact));
const byName = new Intl.Collator("ko").compare;

/** 괄호 안 설명은 지도 검색을 방해해서 뺀다. */
function mapQuery(name: string): string {
  const plain = name.replace(/\s*\([^)]*\)/g, "").trim() || name;
  return plain.includes("대전") ? plain : `대전 ${plain}`;
}

/**
 * 대전 질문의 답변에 나온 가게를 모은다. 띄어쓰기만 다른 이름은 한 곳으로 본다.
 * GenRank 순위로 오해하지 않도록 이름순으로만 늘어놓는다.
 */
export function daejeonShops(weeks: WeekFile[]): Shop[] {
  const found = new Map<string, { name: string; services: Set<string>; answers: number }>();
  for (const w of weeks.slice(0, SHOP_WEEKS)) {
    for (const a of w.questions.find((q) => q.slug === DAEJEON_SLUG)?.answers ?? []) {
      const unique = new Map(a.names.map((n) => [compact(n), n]));
      for (const [key, name] of unique) {
        if (EXCLUDED.has(key)) continue;
        const shop = found.get(key) ?? { name, services: new Set<string>(), answers: 0 };
        shop.services.add(a.service);
        shop.answers++;
        found.set(key, shop);
      }
    }
  }
  return [...found.values()]
    .map((s) => ({
      name: s.name,
      services: [...s.services].sort(byName),
      answers: s.answers,
      mapQuery: mapQuery(s.name),
    }))
    .sort((a, b) => byName(a.name, b.name));
}

export const kakaoMapUrl = (q: string) => `https://map.kakao.com/link/search/${encodeURIComponent(q)}`;
export const naverMapUrl = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;
