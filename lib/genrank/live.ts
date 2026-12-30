// 화면을 그릴 때 GenRank API에 최신 측정 주를 직접 묻는다.
// 저장해 둔 주보다 새 주가 나와 있으면 그 주의 답변을 바로 받아 함께 센다.
// 키가 없거나 API가 답하지 않으면 저장해 둔 파일(data/weeks)만으로 그린다.
// 키는 서버 환경 변수 GENRANK_API_KEY에서만 읽고, 브라우저로 보내지 않는다.
import { cache } from "react";
import { QUESTIONS } from "../tires/questions";
import { loadWeeks } from "../tires/store";
import type { WeekFile } from "../tires/types";
import { toQuestionRecord, type QuestionResults } from "./toQuestionRecord";

const BASE = "https://www.genrank.com/api/v2";
/** 3시간마다 다시 묻는다. 눈 예보와 같은 주기다. */
export const LIVE_SECONDS = 10800;
const WEEKS = 10;
/** 월요일 수집이 밀려도 두 주까지만 바로 받는다. 호출 수를 정해 두기 위해서다. */
const MAX_NEW_WEEKS = 2;

type Runs = { runs: { week_start: string; status: string }[] };
export type Ask = <T>(path: string, params: Record<string, string | number>) => Promise<T>;

/**
 * off: 키가 없어 묻지 않음. same: 저장해 둔 주가 최신. added: 새 주를 API에서 바로 받음.
 * failed: API가 답하지 않아 저장해 둔 주만 보여 줌.
 */
export type LiveState = { status: "off" | "same" | "added" | "failed"; latest: string | null; added: string[] };

const pathOf = (path: string, params: Record<string, string | number>) => {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  return url;
};

const askApi =
  (apiKey: string): Ask =>
  async <T>(path: string, params: Record<string, string | number>) => {
    const res = await fetch(pathOf(path, params), {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: LIVE_SECONDS },
    });
    if (!res.ok) throw new Error(`GenRank API ${res.status}`);
    return (await res.json()) as T;
  };

/** 저장해 둔 주에, API에 새로 나온 주를 더한다. ask가 실패하면 저장해 둔 주를 그대로 돌려준다. */
export async function withLiveWeeks(stored: WeekFile[], ask: Ask, now = new Date()): Promise<{ weeks: WeekFile[]; live: LiveState }> {
  const newest = stored.reduce((max, w) => (w.week > max ? w.week : max), "");
  try {
    const { runs } = await ask<Runs>("/runs", { language: "ko", scope: "national", weeks: WEEKS });
    const done = runs.filter((r) => r.status === "completed").map((r) => r.week_start).sort();
    const added: WeekFile[] = [];
    for (const week of done.filter((w) => w > newest).slice(-MAX_NEW_WEEKS)) {
      try {
        const all = await Promise.all(QUESTIONS.map(({ slug }) => ask<QuestionResults>(`/questions/${slug}/results`, { language: "ko", week })));
        if (all.some((r) => r.week_start !== week)) continue;
        added.push({
          week,
          collectedAt: now.toISOString(),
          source: "GenRank.com",
          api: [`GET ${BASE}/runs?language=ko&scope=national&weeks=${WEEKS}`, `GET ${BASE}/questions/{질문}/results?language=ko&week=${week}`],
          questions: all.map(toQuestionRecord),
        });
      } catch {
        // 그 주에 측정하지 않은 질문이 있으면 월요일 수집 때까지 기다린다.
      }
    }
    const weeks = [...added, ...stored].sort((a, b) => b.week.localeCompare(a.week)).slice(0, WEEKS);
    return { weeks, live: { status: added.length > 0 ? "added" : "same", latest: done.at(-1) ?? null, added: added.map((w) => w.week).sort() } };
  } catch {
    return { weeks: stored, live: { status: "failed", latest: null, added: [] } };
  }
}

/** 화면이 쓰는 측정 주. 한 번 그리는 동안은 한 번만 묻는다. */
export const weeksNow = cache(async (): Promise<{ weeks: WeekFile[]; live: LiveState }> => {
  const stored = loadWeeks();
  const apiKey = process.env.GENRANK_API_KEY;
  if (!apiKey || process.env.GENRANK_LIVE === "off") return { weeks: stored, live: { status: "off", latest: null, added: [] } };
  return withLiveWeeks(stored, askApi(apiKey));
});
