import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { RegionFile, ShopWeek, WeekFile } from "./types";

const WEEK_FILE = /^\d{4}-\d{2}-\d{2}\.json$/;

const dataDir = (name: string) => path.join(process.cwd(), process.env.TIRE_DATA_DIR ?? "data", name);
export const weeksDir = () => dataDir("weeks");
export const regionsDir = () => dataDir("regions");

/** 저장한 측정 주를 최신순으로 읽는다. 아직 수집하지 않았으면 빈 배열. */
function read<T>(dir: string): T[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => WEEK_FILE.test(f))
    .sort()
    .reverse()
    .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as T);
}

export const loadWeeks = (dir = weeksDir()) => read<WeekFile>(dir);

/** 지역 가게 질문의 응답을 저장한 파일. 받은 날과 부른 경로를 보여 줄 때 쓴다. */
export const loadRegionFiles = (dir = regionsDir()) => read<RegionFile>(dir);

/** 가게는 GenRank가 점수를 낼 때 보는 기간과 같은 최근 4주만 본다. */
export const SHOP_WEEKS = 4;

export function loadShopWeeks(region: string, dir = regionsDir()): ShopWeek[] {
  return read<RegionFile>(dir)
    .slice(0, SHOP_WEEKS)
    .flatMap(({ week, regions }) => (regions[region] ? [{ week, ...regions[region] }] : []));
}

/** 한 질문만 남긴다. 그 질문이 없는 주는 뺀다. */
export function onlyQuestion(weeks: WeekFile[], slug: string): WeekFile[] {
  return weeks.map((w) => ({ ...w, questions: w.questions.filter((q) => q.slug === slug) })).filter((w) => w.questions.length > 0);
}

/** 지난 수집의 결과. scripts/collect.ts가 적는다. */
export type CollectStatus = { checkedAt: string; ok: boolean; reason: string };

export const statusFile = () => dataDir("status.json");

export function loadStatus(file = statusFile()): CollectStatus | null {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as CollectStatus) : null;
}

export function period(weeks: { week: string }[]): string {
  const last = weeks[0].week;
  const first = weeks[weeks.length - 1].week;
  return first === last ? `측정 주 ${last}` : `측정 주 ${first} ~ ${last} (${weeks.length}주)`;
}
