import { addDays } from "./dates";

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
