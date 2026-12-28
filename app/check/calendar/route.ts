import { checkEvent } from "@/lib/check/calendar";
import { parseDate } from "@/lib/check/dates";

/** 파일을 서버 응답으로 주면 아이폰에서도 달력 추가 화면이 열린다. */
export function GET(request: Request): Response {
  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!parseDate(date)) return new Response("날짜를 2027-01-28처럼 적어 주세요.", { status: 400 });
  return new Response(checkEvent(date), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="tire-check-${date}.ics"` },
  });
}
