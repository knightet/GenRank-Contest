import { FORECAST_URL, parseForecast } from "@/lib/weather";

const HOURS_3 = 10_800;

/** 대전 7일 예보. 방문자 정보는 보내지 않고, 3시간 동안 저장해 둔 값을 쓴다. */
export async function GET(): Promise<Response> {
  try {
    const res = await fetch(FORECAST_URL, { next: { revalidate: HOURS_3 }, signal: AbortSignal.timeout(6000) });
    const days = res.ok ? parseForecast(await res.json()) : null;
    if (days) return Response.json(days, { headers: { "Cache-Control": `public, s-maxage=${HOURS_3}` } });
  } catch {
    // 아래에서 받지 못했다고 알린다.
  }
  return Response.json({ error: "예보를 받지 못했습니다." }, { status: 502, headers: { "Cache-Control": "no-store" } });
}
