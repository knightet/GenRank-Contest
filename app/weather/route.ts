import { FAILED } from "@/lib/notices";
import { daysOf, HOURS_3, snowByRegion } from "@/lib/forecast";
import { regionOf } from "@/lib/regions";

/** region이 있으면 그 지역의 7일 예보, 없으면 눈이 오는 지역들. 방문자 정보는 보내지 않고, 3시간 동안 저장해 둔 값을 쓴다. */
export async function GET(request: Request): Promise<Response> {
  const slug = new URL(request.url).searchParams.get("region");
  const region = regionOf(slug);
  if (slug !== null && !region) return Response.json({ error: "없는 지역입니다." }, { status: 400 });
  const body = region ? await daysOf(region) : await snowByRegion();
  if (body) return Response.json(body, { headers: { "Cache-Control": `public, s-maxage=${HOURS_3}` } });
  return Response.json({ error: FAILED.forecastApi }, { status: 502, headers: { "Cache-Control": "no-store" } });
}
