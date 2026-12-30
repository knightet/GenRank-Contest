import notShops from "../../data/not-shops.json";
import type { ShopWeek } from "./types";

export type Shop = {
  name: string;
  /** 이 이름을 부른 AI 서비스 (가나다순) */
  services: string[];
  answers: number;
  /** 최근 측정 주마다 이름이 나왔나 (오래된 주부터) */
  weeks: boolean[];
  mapQuery: string;
  /** GenRank.com 브랜드 페이지의 slug */
  brand: string | null;
};

const compact = (s: string) => s.replace(/\s+/g, "").toLowerCase();
const EXCLUDED = new Set([...notShops.apps, ...notShops.chainsWithoutBranch].map(compact));
const APPS = new Set(notShops.apps.map(compact));
export const isApp = (name: string) => APPS.has(compact(name));
const byName = new Intl.Collator("ko").compare;

/** 괄호 안 설명은 지도 검색을 방해해서 뺀다. 다른 지역의 같은 이름이 나오지 않게 지역을 붙인다. */
function mapQuery(name: string, region: string): string {
  const plain = name.replace(/\s*\([^)]*\)/g, "").trim() || name;
  return plain.includes(region) ? plain : `${region} ${plain}`;
}

/** 측정 주마다 이 가게를 부른 AI (최신 주부터) */
export function shopHistory(weeks: ShopWeek[], name: string): { week: string; services: string[] }[] {
  const key = compact(name);
  return weeks.map(({ week, answers }) => ({ week, services: answers.filter((a) => a.names.some((n) => compact(n) === key)).map((a) => a.service) }));
}

export type ShopChange = { week: string; before: string; added: string[]; gone: string[]; kept: number };

/** 한 주의 답변에 나온 가게 이름. 띄어쓰기만 다른 이름은 한 곳으로 본다. */
function namesIn({ answers }: ShopWeek): Map<string, string> {
  return new Map(answers.flatMap((a) => a.names.map((n) => [compact(n), n] as const)).filter(([key]) => !EXCLUDED.has(key)));
}

/** 가장 최근 측정 주의 가게 이름을 그 앞 주와 견준다. 견줄 주가 없으면 null */
export function shopChange(weeks: ShopWeek[]): ShopChange | null {
  const [now, before] = [...weeks].sort((a, b) => b.week.localeCompare(a.week));
  if (!now || !before) return null;
  const [current, previous] = [namesIn(now), namesIn(before)];
  const only = (a: Map<string, string>, b: Map<string, string>) => [...a].filter(([key]) => !b.has(key)).map(([, name]) => name).sort(byName);
  const added = only(current, previous);
  return { week: now.week, before: before.week, added, gone: only(previous, current), kept: current.size - added.length };
}

/** 따로 페이지를 만드는 가게. AI 한 곳만 부른 이름은 잘못 부른 것일 수 있어 뺀다. */
export const hasPage = (s: Shop): s is Shop & { brand: string } => s.brand !== null && s.services.length > 1;

/**
 * 한 지역의 답변에 나온 가게를 모은다. 띄어쓰기만 다른 이름은 한 곳으로 본다.
 * GenRank 순위로 오해하지 않도록 이름순으로만 늘어놓는다.
 */
export function regionShops(weeks: ShopWeek[], region: string): Shop[] {
  const found = new Map<string, { name: string; services: Set<string>; answers: number; weeks: Set<string>; brand: string | null }>();
  for (const { week, answers, brands } of weeks) {
    for (const a of answers) {
      const unique = new Map(a.names.map((n) => [compact(n), n]));
      for (const [key, name] of unique) {
        if (EXCLUDED.has(key)) continue;
        const shop = found.get(key) ?? { name, services: new Set<string>(), answers: 0, weeks: new Set<string>(), brand: brands[name] ?? null };
        shop.services.add(a.service);
        shop.weeks.add(week);
        shop.answers++;
        found.set(key, shop);
      }
    }
  }
  const dates = weeks.map((w) => w.week).sort();
  return [...found.values()]
    .map((s) => ({ name: s.name, services: [...s.services].sort(byName), answers: s.answers, weeks: dates.map((d) => s.weeks.has(d)), mapQuery: mapQuery(s.name, region), brand: s.brand }))
    .sort((a, b) => byName(a.name, b.name));
}
