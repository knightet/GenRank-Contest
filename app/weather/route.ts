import { REGIONS, regionOf } from "@/lib/regions";
import { firstSnow, forecastUrl, parseForecast } from "@/lib/weather";

const HOURS_3 = 10_800;

async function forecast(regions: { lat: number; lon: number }[]): Promise<unknown> {
  const res = await fetch(forecastUrl(regions), { next: { revalidate: HOURS_3 }, signal: AbortSignal.timeout(6000) });
  return res.ok ? res.json() : null;
}

/** 모든 지역에서 눈이 오는 첫날만 추린다. 한 곳이라도 모양이 다르면 전체를 못 받은 것으로 본다. */
async function snowByRegion() {
  const list = await forecast(REGIONS);
  if (!Array.isArray(list) || list.length !== REGIONS.length) return null;
  const found = list.map((body, i) => ({ slug: REGIONS[i].slug, days: parseForecast(body) }));
  if (found.some((f) => f.days === null)) return null;
  return Object.fromEntries(found.flatMap(({ slug, days }) => {
    const day = firstSnow(days!);
    return day ? [[slug, { date: day.date, snow: day.snow }]] : [];
  }));
}

/** region이 있으면 그 지역의 7일 예보, 없으면 눈이 오는 지역들. 방문자 정보는 보내지 않고, 3시간 동안 저장해 둔 값을 쓴다. */
export async function GET(request: Request): Promise<Response> {
  const slug = new URL(request.url).searchParams.get("region");
  const region = regionOf(slug);
  if (slug !== null && !region) return Response.json({ error: "없는 지역입니다." }, { status: 400 });
  try {
    const body = region ? parseForecast(await forecast([region])) : await snowByRegion();
    if (body) return Response.json(body, { headers: { "Cache-Control": `public, s-maxage=${HOURS_3}` } });
  } catch {
    // 아래에서 받지 못했다고 알린다.
  }
  return Response.json({ error: "예보를 받지 못했습니다." }, { status: 502, headers: { "Cache-Control": "no-store" } });
}
