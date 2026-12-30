export type Day = { date: string; min: number; snow: number };
export type SnowDay = Pick<Day, "date" | "snow">;
/** 눈 예보가 있는 지역만, 눈이 오는 첫날 */
export type SnowByRegion = Record<string, SnowDay>;

/** 여러 곳을 한 번에 물으면 응답은 같은 순서의 배열로 온다. */
export const forecastUrl = (places: { lat: number; lon: number }[]) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${places.map((p) => p.lat).join()}&longitude=${places.map((p) => p.lon).join()}&daily=temperature_2m_min,snowfall_sum&timezone=Asia%2FSeoul&forecast_days=7`;

/** AI들이 겨울 타이어로 바꿀 때라고 말한 기온 */
const WINTER_TEMP = 7;
/** 이보다 적은 눈은 예보에서 흔들리는 값이라 "약한 눈"으로만 알린다. */
const SNOW_CM = 0.5;

/** 모양이 다르거나 빈 값이 있으면 null. 화면은 null을 "받지 못함"으로 알린다. */
export function parseForecast(body: unknown): Day[] | null {
  const d = (body as { daily?: { time?: unknown[]; temperature_2m_min?: unknown[]; snowfall_sum?: unknown[] } } | null)?.daily;
  if (!Array.isArray(d?.time) || d.time.length === 0) return null;
  const days = d.time.map((date, i) => ({ date, min: d.temperature_2m_min?.[i], snow: d.snowfall_sum?.[i] }));
  return days.every((x): x is Day => typeof x.date === "string" && typeof x.min === "number" && typeof x.snow === "number") ? days : null;
}

export const firstSnow = (days: Day[]): Day | null => days.find((d) => d.snow >= SNOW_CM) ?? null;

/** 지난 날의 예보는 뺀다. */
export const upcoming = (snow: SnowByRegion, now: string): SnowByRegion => Object.fromEntries(Object.entries(snow).filter(([, d]) => d.date >= now));

/** 눈이 가장 먼저 오는 날과 그날의 지역. 눈이 많이 오는 곳부터. */
export function earliest(snow: SnowByRegion): { date: string; slugs: string[] } | null {
  const list = Object.entries(snow);
  if (list.length === 0) return null;
  const date = list.map(([, d]) => d.date).sort()[0];
  return { date, slugs: list.filter(([, d]) => d.date === date).sort((a, b) => b[1].snow - a[1].snow).map(([slug]) => slug) };
}

/** 재야 할 까닭이 되는 날을 고른다. */
export function outlook(days: Day[]) {
  return {
    snow: firstSnow(days),
    light: days.some((d) => d.snow > 0),
    coldest: days.reduce((a, b) => (b.min < a.min ? b : a)),
    allCold: days.every((d) => d.min < WINTER_TEMP),
  };
}
