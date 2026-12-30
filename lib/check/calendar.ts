import { addDays, parseDate } from "./dates";

/** 겨울이 끝나는 2월 말까지 남은 월요일 수. 겨울이 아니면 8번만 알린다. */
export function weeklyCount(date: string): number {
  const d = parseDate(date)!;
  const end = new Date(d.getMonth() >= 8 ? d.getFullYear() + 1 : d.getFullYear(), 2, 0);
  const weeks = Math.floor((end.getTime() - d.getTime()) / (7 * 86_400_000)) + 1;
  return weeks >= 1 && weeks <= 26 ? weeks : 8;
}

/** date부터 매주 같은 요일에 되풀이하는 알림. 새 측정 주와 눈 예보를 보러 다시 여는 날이다. */
export function weeklyEvent(date: string, site: string, now = new Date()): string {
  const day = (d: string) => d.replaceAll("-", "");
  const title = "타이어: 이번 주 눈 예보와 새 AI 답변 보기";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//tire-card//KO",
    "BEGIN:VEVENT",
    `UID:tire-weekly-${date}@tire-card`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${day(date)}`,
    `DTEND;VALUE=DATE:${day(addDays(date, 1))}`,
    `RRULE:FREQ=WEEKLY;COUNT=${weeklyCount(date)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:월요일마다 새 측정 주의 AI 답변이 들어옵니다. 내 지역의 7일 눈 예보도 함께 보세요. ${site}`,
    `URL:${site}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "TRIGGER:PT18H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** 하루 종일 일정. 그날 저녁 6시에 알린다. snow면 다음 날 눈이 온다고 적는다. */
export function checkEvent(date: string, snow = false, now = new Date()): string {
  const title = snow ? "내일 눈 예보, 타이어 홈 깊이 재기" : "타이어 홈 깊이 다시 재기";
  const day = (d: string) => d.replaceAll("-", "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//tire-card//KO",
    "BEGIN:VEVENT",
    `UID:tire-${snow ? "snow" : "check"}-${date}@tire-card`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${day(date)}`,
    `DTEND;VALUE=DATE:${day(addDays(date, 1))}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${snow ? "눈이 오기 전에 카드 두 장으로 네 바퀴를 재 두세요. 예보는 바뀔 수 있습니다." : "카드 두 장으로 네 바퀴를 재는 날입니다."}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "TRIGGER:PT18H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
