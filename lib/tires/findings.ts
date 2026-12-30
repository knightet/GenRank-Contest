import type { AnswerRecord, WeekFile } from "./types";

export const WINTER_SLUG = "tires-winter-driving-ko";

export type WeekCount = { week: string; total: number; depth: number };
export type Evidence = { week: string; service: string; slug: string; question: string; mm: number | null; quote: string };

const answersOf = (w: WeekFile, slug?: string): AnswerRecord[] => w.questions.filter((q) => !slug || q.slug === slug).flatMap((q) => q.answers);
const oldestFirst = (weeks: WeekFile[]) => [...weeks].sort((a, b) => a.week.localeCompare(b.week));

/** 주마다 홈 깊이나 마모를 말한 답변 수 (오래된 주부터) */
export function depthByWeek(weeks: WeekFile[]): WeekCount[] {
  return oldestFirst(weeks).map((w) => {
    const answers = answersOf(w);
    return { week: w.week, total: answers.length, depth: answers.filter((a) => a.criteria).length };
  });
}

/**
 * 가장 최근 주부터 거꾸로, 홈 깊이를 한 편도 말하지 않은 기간. 두 주보다 짧으면 null.
 * sameServices: 지금도 측정하는 AI만 골라 그전과 비교한 값. 측정 대상이 바뀐 탓인지 가려 준다.
 */
export function quietPeriod(weeks: WeekFile[]) {
  const counts = depthByWeek(weeks);
  let start = counts.length;
  while (start > 0 && counts[start - 1].depth === 0) start--;
  if (counts.length - start < 2 || start === 0) return null;

  const from = counts[start].week;
  const quiet = weeks.filter((w) => w.week >= from);
  const before = weeks.filter((w) => w.week < from);
  const now = new Set(answersOf(oldestFirst(weeks).at(-1)!).map((a) => a.serviceId));
  const kept = before.flatMap((w) => answersOf(w)).filter((a) => now.has(a.serviceId));
  const sum = (list: WeekCount[]) => ({ weeks: list.length, total: list.reduce((n, c) => n + c.total, 0), depth: list.reduce((n, c) => n + c.depth, 0) });
  const winter = quiet.flatMap((w) => answersOf(w, WINTER_SLUG));
  return {
    from,
    quiet: sum(counts.slice(start)),
    before: sum(counts.slice(0, start)),
    sameServices: { total: kept.length, depth: kept.filter((a) => a.criteria).length },
    /** 기준 없이 마모를 확인하라고만 한 답변 */
    wearOnly: quiet.flatMap((w) => answersOf(w)).filter((a) => a.wear && !a.criteria).length,
    winter: { total: winter.length, temperature: winter.filter((a) => a.temperature).length, pressure: winter.filter((a) => a.pressure).length },
  };
}

/** 홈 깊이를 말하지 않은 기간에 AI가 대신 말한 문장. AI마다 가장 최근 하나씩. */
export function saidInstead(weeks: WeekFile[], from: string, max = 3): { week: string; service: string; quote: string }[] {
  const said = oldestFirst(weeks)
    .filter((w) => w.week >= from)
    .reverse()
    .flatMap((w) => answersOf(w, WINTER_SLUG).flatMap((a) => (a.temperatureQuote ? [{ week: w.week, service: a.service, quote: a.temperatureQuote }] : [])));
  return [...Map.groupBy(said, (s) => s.service).values()].map((list) => list[0]).slice(0, max);
}

/** 교체 기준을 말한 문장 (최신 주부터) */
export function evidence(weeks: WeekFile[]): Evidence[] {
  return oldestFirst(weeks)
    .reverse()
    .flatMap((w) => w.questions.flatMap((q) => q.answers.flatMap((a) => (a.quote ? [{ week: w.week, service: a.service, slug: q.slug, question: q.text, mm: a.replaceMm, quote: a.quote }] : []))));
}

/** 같은 AI가 처음과 나중에 다른 숫자를 말한 경우 */
export function changedMinds(weeks: WeekFile[]): { service: string; first: Evidence; last: Evidence }[] {
  const byService = Map.groupBy(evidence(weeks).filter((e) => e.mm !== null), (e) => e.service);
  return [...byService].map(([service, said]) => ({ service, first: said.at(-1)!, last: said[0] })).filter(({ first, last }) => first.mm !== last.mm);
}
