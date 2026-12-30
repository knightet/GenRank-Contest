import { checkEvent, weeklyEvent } from "@/lib/check/calendar";
import { SITE_URL } from "@/lib/site";
import { parseDate } from "@/lib/check/dates";

/** for=snow면 눈 오기 전날 알림, for=weekly면 그날부터 매주 되풀이하는 알림. 파일을 서버 응답으로 주면 아이폰에서도 달력 추가 화면이 열린다. */
export function GET(request: Request): Response {
  const query = new URL(request.url).searchParams;
  const date = query.get("date") ?? "";
  if (!parseDate(date)) return new Response("날짜를 2027-01-28처럼 적어 주세요.", { status: 400 });
  const file = query.get("for") === "weekly" ? weeklyEvent(date, SITE_URL) : checkEvent(date, query.get("for") === "snow");
  return new Response(file, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="tire-check-${date}.ics"` },
  });
}
