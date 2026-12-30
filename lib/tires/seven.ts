import type { WeekFile } from "./types";

/** 한 달을 초, 중순, 말로 나눈 자리. 말하지 않았으면 중순으로 본다. */
const PART: Record<string, number> = { 초: 0, 초순: 0, 초중순: 0, 중: 1, 중순: 1, 말: 2, 하순: 2 };
/** 겨울 타이어를 끼는 철의 달만 읽는다. 3월 같은 빼는 때는 세지 않는다. */
const MONTH = /(?<!\d)(9|1[0-2])월\s*(초중순|초순|중순|하순|초|중|말)?/g;

export type Said = { label: string; order: number };
export type SevenPeriod = { service: string; week: string; slug: string; quote: string; from: Said; to: Said };

/** 문장에 나온 달 가운데 가장 이른 때와 가장 늦은 때. 달이 없으면 null */
export function periodIn(quote: string): { from: Said; to: Said } | null {
  const said = [...quote.matchAll(MONTH)].map((m) => ({ label: `${m[1]}월${m[2] ? ` ${m[2]}` : ""}`, order: Number(m[1]) * 3 + (m[2] ? PART[m[2]] : 1) }));
  if (said.length === 0) return null;
  const sorted = [...said].sort((a, b) => a.order - b.order);
  return { from: sorted[0], to: sorted.at(-1)! };
}

/** 7도를 말한 답변과, 그 문장에 함께 적힌 시기 */
export function sevenSaid(weeks: WeekFile[]) {
  const answers = weeks.flatMap((w) => w.questions.flatMap((q) => q.answers.map((a) => ({ week: w.week, slug: q.slug, ...a }))));
  const said = answers.filter((a) => a.temperature);
  const periods: SevenPeriod[] = said.flatMap((a) => {
    const period = a.temperatureQuote && periodIn(a.temperatureQuote);
    return period ? [{ service: a.service, week: a.week, slug: a.slug, quote: a.temperatureQuote!, ...period }] : [];
  });
  const newest = (a: SevenPeriod, b: SevenPeriod) => b.week.localeCompare(a.week);
  const earliest = [...periods].sort((a, b) => a.from.order - b.from.order || newest(a, b))[0] ?? null;
  const latest = [...periods].sort((a, b) => b.from.order - a.from.order || newest(a, b))[0] ?? null;
  const end = [...periods].sort((a, b) => b.to.order - a.to.order)[0] ?? null;
  return { total: answers.length, said: said.length, periods, earliest, latest, end: end?.to ?? null };
}
