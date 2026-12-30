import { today } from "@/lib/check/dates";
import type { RegionFile, WeekFile } from "./types";

/** 저장해 둔 측정 주 하나가 언제, 얼마나 받은 것인지 */
export type StoredWeek = {
  week: string;
  /** API 응답을 받아 저장한 날 */
  received: string;
  /** 전국 질문의 답변 수 */
  national: number;
  /** 지역 가게 질문의 답변 수와 지역 수. 그 주의 지역 파일이 없으면 null (가게는 최근 4주만 받는다) */
  regional: { answers: number; regions: number; received: string } | null;
};

/** 화면의 숫자가 어느 주의 어떤 응답에서 왔는지, 저장한 파일을 그대로 센다. 최신 주부터. */
export function storedWeeks(weeks: WeekFile[], regions: RegionFile[]): StoredWeek[] {
  return [...weeks]
    .sort((a, b) => b.week.localeCompare(a.week))
    .map((w) => {
      const r = regions.find((x) => x.week === w.week);
      return {
        week: w.week,
        received: today(new Date(w.collectedAt)),
        national: w.questions.reduce((sum, q) => sum + q.answers.length, 0),
        regional: r ? { answers: Object.values(r.regions).reduce((sum, x) => sum + x.answers.length, 0), regions: Object.keys(r.regions).length, received: today(new Date(r.collectedAt)) } : null,
      };
    });
}

/** 파일마다 적어 둔 호출 경로에서 측정 주만 지워 겹치지 않게 모은다. */
export function apiPaths(files: { api?: string[] }[]): string[] {
  return [...new Set(files.flatMap((f) => f.api ?? []).map((p) => p.replace(/([?&]week=)\d{4}-\d{2}-\d{2}/, "$1{측정 주}")))];
}
