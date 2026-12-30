import { describe, expect, it } from "vitest";
import { weeklyCount, weeklyEvent } from "@/lib/check/calendar";
import { EMPTY, FAILED, WAITING } from "@/lib/notices";
import { loadWeeks } from "@/lib/tires/store";
import type { AnswerRecord, WeekFile } from "@/lib/tires/types";
import { newWeeksSince, nextCollect, weekChange } from "@/lib/tires/weekly";

const answer = (over: Partial<AnswerRecord>): AnswerRecord => ({ serviceId: "a/b", service: "B", criteria: false, method: false, wear: false, pressure: false, replaceMm: null, replaceHalf: false, quote: null, temperature: false, temperatureQuote: null, names: [], ...over });
const week = (date: string, answers: AnswerRecord[]): WeekFile => ({ week: date, collectedAt: `${date}T00:00:00.000Z`, source: "GenRank.com", questions: [{ slug: "q", text: "질문", answers, brands: {} }] });

describe("이번 주에 달라진 것", () => {
  it("가장 최근 주와 그 앞 주를 센다", () => {
    const change = weekChange([week("2026-12-13", [answer({ temperature: true }), answer({ criteria: true })]), week("2026-12-20", [answer({ temperature: true }), answer({ temperature: true })])])!;
    expect(change.week).toBe("2026-12-20");
    expect(change.now).toEqual({ total: 2, seven: 2, depth: 0 });
    expect(change.before).toEqual({ week: "2026-12-13", total: 2, seven: 1, depth: 1 });
    expect(change.quietWeeks).toBe(1);
  });

  it("다음 측정 주는 여드레 뒤 월요일에 받는다", () => {
    expect(nextCollect("2026-12-27")).toBe("2027-01-04");
    expect(new Date(2027, 0, 4).getDay()).toBe(1);
  });

  it("한 주뿐이면 앞 주는 없고, 받은 주가 없으면 null이다", () => {
    expect(weekChange([week("2026-12-20", [answer({})])])!.before).toBeNull();
    expect(weekChange([])).toBeNull();
  });

  it("지난번에 본 주 뒤로 들어온 주를 센다", () => {
    expect(newWeeksSince(["2026-12-27", "2026-12-20", "2026-12-13"], "2026-12-13")).toBe(2);
    expect(newWeeksSince(["2026-12-27"], "2026-12-27")).toBe(0);
  });

  it("저장한 주마다 어느 API 경로의 응답인지 적혀 있다", () => {
    const weeks = loadWeeks();
    expect(weeks.length).toBeGreaterThan(0);
    for (const w of weeks) {
      expect(w.api?.[0]).toContain("https://www.genrank.com/api/v2/runs");
      expect(w.api?.[1]).toContain(`/results?language=ko&week=${w.week}`);
    }
  });
});

describe("매주 월요일 알림", () => {
  it("2월 말까지 남은 월요일만큼 되풀이한다", () => {
    expect(weeklyCount("2027-01-04")).toBe(8);
    expect(weeklyCount("2027-02-22")).toBe(1);
    expect(weeklyCount("2026-11-02")).toBe(17);
  });

  it("겨울이 아니면 8번만 알린다", () => {
    expect(weeklyCount("2027-06-07")).toBe(8);
  });

  it("되풀이 규칙과 사이트 주소를 적는다", () => {
    const file = weeklyEvent("2027-01-04", "https://example.test", new Date("2026-12-30T00:00:00Z"));
    expect(file).toContain("RRULE:FREQ=WEEKLY;COUNT=8");
    expect(file).toContain("DTSTART;VALUE=DATE:20270104");
    expect(file).toContain("URL:https://example.test");
    expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});

describe("안내 문구", () => {
  it("빈 결과, 느린 응답, 받지 못한 때의 말이 비어 있지 않다", () => {
    const said = [EMPTY.noData, EMPTY.noRegionShops("대전"), EMPTY.noSearch("둔산"), EMPTY.noSearch(""), WAITING.forecast("대전"), WAITING.forecastSlow, FAILED.forecast("대전"), FAILED.collect("12월 30일", "호출 한도 초과"), FAILED.lateWeek("1월 3일"), FAILED.stillWorks("12월 27일")];
    for (const text of said) expect(text.trim().length).toBeGreaterThan(8);
    expect(EMPTY.noRegionShops("대전")).toContain("대전");
    expect(FAILED.collect("12월 30일", "호출 한도 초과")).toContain("호출 한도 초과");
  });
});
