import { checkEvent } from "@/lib/check/calendar";
import { parseDate } from "@/lib/check/dates";

/** for=snow면 눈 오기 전날 알림. 파일을 서버 응답으로 주면 아이폰에서도 달력 추가 화면이 열린다. */
export function GET(request: Request): Response {
  const query = new URL(request.url).searchParams;
  const date = query.get("date") ?? "";
  if (!parseDate(date)) return new Response("날짜를 2027-01-28처럼 적어 주세요.", { status: 400 });
  return new Response(checkEvent(date, query.get("for") === "snow"), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="tire-check-${date}.ics"` },
  });
}
