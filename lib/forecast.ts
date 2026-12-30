import { REGIONS } from "./regions";
import { firstSnow, forecastUrl, parseForecast, type Day, type SnowByRegion } from "./weather";

/** 화면과 예보를 다시 만드는 간격(초). 페이지의 revalidate는 글자 그대로 적어야 해서 같은 값을 따로 적는다. */
export const HOURS_3 = 10_800;

async function forecast(places: { lat: number; lon: number }[]): Promise<unknown> {
  const res = await fetch(forecastUrl(places), { next: { revalidate: HOURS_3 }, signal: AbortSignal.timeout(6000) });
  return res.ok ? res.json() : null;
}

export async function daysOf(place: { lat: number; lon: number }): Promise<Day[] | null> {
  try {
    return parseForecast(await forecast([place]));
  } catch {
    return null;
  }
}

/** 모든 지역에서 눈이 오는 첫날만 추린다. 한 곳이라도 모양이 다르면 전체를 못 받은 것으로 본다. */
export async function snowByRegion(): Promise<SnowByRegion | null> {
  try {
    const list = await forecast(REGIONS);
    if (!Array.isArray(list) || list.length !== REGIONS.length) return null;
    const found = list.map((body, i) => ({ slug: REGIONS[i].slug, days: parseForecast(body) }));
    if (found.some((f) => f.days === null)) return null;
    return Object.fromEntries(found.flatMap(({ slug, days }) => {
      const day = firstSnow(days!);
      return day ? [[slug, { date: day.date, snow: day.snow }]] : [];
    }));
  } catch {
    return null;
  }
}
