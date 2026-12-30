import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { WeekFile } from "./types";

const WEEK_FILE = /^\d{4}-\d{2}-\d{2}\.json$/;

export const weeksDir = () => path.join(process.cwd(), process.env.TIRE_DATA_DIR ?? "data", "weeks");

/** 저장한 측정 주를 최신순으로 읽는다. 아직 수집하지 않았으면 빈 배열. */
export function loadWeeks(dir = weeksDir()): WeekFile[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => WEEK_FILE.test(f))
    .sort()
    .reverse()
    .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as WeekFile);
}

/** 한 질문만 남긴다. 그 질문이 없는 주는 뺀다. */
export function onlyQuestion(weeks: WeekFile[], slug: string): WeekFile[] {
  return weeks.map((w) => ({ ...w, questions: w.questions.filter((q) => q.slug === slug) })).filter((w) => w.questions.length > 0);
}

/** 지난 수집의 결과. scripts/collect.ts가 적는다. */
export type CollectStatus = { checkedAt: string; ok: boolean; reason: string };

export const statusFile = () => path.join(weeksDir(), "..", "status.json");

export function loadStatus(file = statusFile()): CollectStatus | null {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as CollectStatus) : null;
}

export function period(weeks: WeekFile[]): string {
  const last = weeks[0].week;
  const first = weeks[weeks.length - 1].week;
  return first === last ? `측정 주 ${last}` : `측정 주 ${first} ~ ${last} (${weeks.length}주)`;
}
