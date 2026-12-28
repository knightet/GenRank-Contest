import { addDays } from "./dates";

/** 하루 종일 일정. 그날 저녁 6시에 알린다. */
export function checkEvent(date: string, now = new Date()): string {
  const day = (d: string) => d.replaceAll("-", "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//tire-coin//KO",
    "BEGIN:VEVENT",
    `UID:tire-check-${date}@tire-coin`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${day(date)}`,
    `DTEND;VALUE=DATE:${day(addDays(date, 1))}`,
    "SUMMARY:타이어 홈 깊이 다시 재기",
    "DESCRIPTION:100원 동전으로 네 바퀴를 재는 날입니다.",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:타이어 홈 깊이 다시 재기",
    "TRIGGER:PT18H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
