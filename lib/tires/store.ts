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

export function period(weeks: WeekFile[]): string {
  const last = weeks[0].week;
  const first = weeks[weeks.length - 1].week;
  return first === last ? `측정 주 ${last}` : `측정 주 ${first} ~ ${last} (${weeks.length}주)`;
}
