import { addDays } from "../check/dates";
import type { WeekFile } from "./types";

export type WeekTally = { total: number; seven: number; depth: number };
export type WeekChange = {
  /** 가장 최근 측정 주 */
  week: string;
  now: WeekTally;
  /** 그 앞 주. 한 주뿐이면 null */
  before: (WeekTally & { week: string }) | null;
  /** 가장 최근 주부터 거꾸로, 홈 깊이를 한 편도 말하지 않은 주 수 */
  quietWeeks: number;
  /** 다음 측정 주를 받는 월요일 */
  next: string;
};

const tally = (w: WeekFile): WeekTally => {
  const answers = w.questions.flatMap((q) => q.answers);
  return { total: answers.length, seven: answers.filter((a) => a.temperature).length, depth: answers.filter((a) => a.criteria).length };
};

/** 측정 주는 일요일에 시작한다. 다음 주가 시작한 다음 날인 월요일에 받는다(.github/workflows/collect.yml). */
export const nextCollect = (week: string) => addDays(week, 8);

/** 가장 최근 측정 주가 그 앞 주와 무엇이 다른지 센다. 받은 주가 없으면 null */
export function weekChange(weeks: WeekFile[]): WeekChange | null {
  const sorted = [...weeks].sort((a, b) => b.week.localeCompare(a.week));
  if (sorted.length === 0) return null;
  const counts = sorted.map(tally);
  const quiet = counts.findIndex((c) => c.depth > 0);
  return {
    week: sorted[0].week,
    now: counts[0],
    before: sorted[1] ? { week: sorted[1].week, ...counts[1] } : null,
    quietWeeks: quiet === -1 ? counts.length : quiet,
    next: nextCollect(sorted[0].week),
  };
}

/** 지난번에 본 측정 주 뒤로 새로 들어온 주 수 */
export const newWeeksSince = (weeks: string[], seen: string) => weeks.filter((w) => w > seen).length;
