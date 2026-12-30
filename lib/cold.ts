/** AI들이 겨울 타이어로 바꿀 때라고 말한 기온 */
export const WINTER_TEMP = 7;
/** 이만큼 잇달아 7도 밑이면 추위가 자리 잡았다고 본다. */
const STAY_DAYS = 7;

export type MeanDay = { date: string; mean: number };
/** first: 하루 평균 기온이 처음 7도 밑으로 내려간 날. stay: 7일 내내 7도 밑인 날들이 시작된 날. 아직 없으면 null */
export type ColdDates = { first: string | null; stay: string | null };
export type ColdFile = { source: "Open-Meteo.com"; from: string; to: string; regions: Record<string, ColdDates> };

/** 가을부터 겨울까지를 한 철로 센다. 9월 전이면 지난해 9월 1일부터. */
export function seasonStart(today: string): string {
  const [year, month] = today.split("-").map(Number);
  return `${month >= 9 ? year : year - 1}-09-01`;
}

export function coldDates(days: MeanDay[]): ColdDates {
  const below = days.map((d) => d.mean < WINTER_TEMP);
  const first = below.indexOf(true);
  const stay = below.findIndex((_, i) => i + STAY_DAYS <= below.length && below.slice(i, i + STAY_DAYS).every(Boolean));
  return { first: days[first]?.date ?? null, stay: days[stay]?.date ?? null };
}

/** 모양이 다르거나 빈 날이 섞여 있으면 null. 끝의 빈 날(아직 기록이 없는 날)은 잘라 낸다. */
export function parseMeans(body: unknown): MeanDay[] | null {
  const d = (body as { daily?: { time?: unknown[]; temperature_2m_mean?: unknown[] } } | null)?.daily;
  if (!Array.isArray(d?.time) || !Array.isArray(d.temperature_2m_mean)) return null;
  const days = d.time.map((date, i) => ({ date, mean: d.temperature_2m_mean![i] }));
  while (days.length > 0 && days.at(-1)!.mean === null) days.pop();
  return days.length > 0 && days.every((x): x is MeanDay => typeof x.date === "string" && typeof x.mean === "number") ? days : null;
}

export const archiveUrl = (places: { lat: number; lon: number }[], from: string, to: string) =>
  `https://archive-api.open-meteo.com/v1/archive?latitude=${places.map((p) => p.lat).join()}&longitude=${places.map((p) => p.lon).join()}&start_date=${from}&end_date=${to}&daily=temperature_2m_mean&timezone=Asia%2FSeoul`;

/** 가장 이른 곳과 가장 늦은 곳. 아직 내려가지 않은 곳은 따로 센다. */
export function coldSpread(regions: Record<string, ColdDates>) {
  const dated = Object.entries(regions).flatMap(([slug, d]) => (d.first ? [{ slug, date: d.first }] : [])).sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
  if (dated.length === 0) return null;
  const at = (date: string) => dated.filter((d) => d.date === date).map((d) => d.slug);
  return { dated, earliest: { date: dated[0].date, slugs: at(dated[0].date) }, latest: { date: dated.at(-1)!.date, slugs: at(dated.at(-1)!.date) }, notYet: Object.keys(regions).length - dated.length };
}

const md = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;

/** 한 지역의 날짜를 문장으로. 받침에 따라 달라지는 조사를 피하려고 "~의 하루 평균 기온은"으로 쓴다. */
export function coldText(name: string, dates: ColdDates, to: string): string {
  if (!dates.first) return `${name}의 하루 평균 기온은 ${md(to)}까지 ${WINTER_TEMP}도 밑으로 내려간 날이 없습니다.`;
  const first = `${name}의 하루 평균 기온은 ${md(dates.first)}에 처음 ${WINTER_TEMP}도 밑으로 내려갔`;
  if (!dates.stay) return `${first}지만, ${md(to)}까지 7일 내내 ${WINTER_TEMP}도 밑인 적은 없습니다.`;
  return dates.stay === dates.first ? `${first}고, 그날부터 7일 내내 ${WINTER_TEMP}도 밑이었습니다.` : `${first}고, ${md(dates.stay)}부터는 7일 내내 ${WINTER_TEMP}도 밑이었습니다.`;
}

/** 이른 날일수록 작은 수(0~3). 지도에서 밝기를 정한다. 아직 내려가지 않은 곳은 null */
export function coldSteps(regions: Record<string, ColdDates>): Record<string, number | null> {
  const dates = [...new Set(Object.values(regions).flatMap((d) => (d.first ? [d.first] : [])))].sort();
  return Object.fromEntries(Object.entries(regions).map(([slug, d]) => [slug, d.first ? (dates.length < 2 ? 0 : Math.round((dates.indexOf(d.first) / (dates.length - 1)) * 3)) : null]));
}
