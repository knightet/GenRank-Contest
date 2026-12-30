import { isApp, type Shop } from "./shops";
import type { ShopWeek } from "./types";

/** 가게 이름을 말한 AI가 몇 곳인지 센다. byServices[0]은 한 곳만 말한 이름 수. 여러 지역을 합칠 때는 지역마다 따로 센 목록을 이어 붙인다. */
export function nameSpread(shops: Shop[]): { names: number; single: number; everyWeek: number; byServices: number[] } {
  const byServices = Array.from({ length: Math.max(1, ...shops.map((s) => s.services.length)) }, () => 0);
  for (const s of shops) byServices[s.services.length - 1]++;
  return { names: shops.length, single: byServices[0], everyWeek: shops.filter((s) => s.weeks.every(Boolean)).length, byServices };
}

/** AI 서비스마다, 가게를 물은 답변 중 앱이나 쇼핑몰 이름이 나온 답변 수 (비율이 높은 순) */
export function appMentions(weeks: ShopWeek[]): { service: string; total: number; apps: number }[] {
  const answers = Map.groupBy(weeks.flatMap((w) => w.answers), (a) => a.service);
  return [...answers]
    .map(([service, list]) => ({ service, total: list.length, apps: list.filter((a) => a.names.some(isApp)).length }))
    .sort((a, b) => b.apps / b.total - a.apps / a.total || a.service.localeCompare(b.service));
}
