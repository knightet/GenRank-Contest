import { sideGap, tireLines, trendText } from "../lib/check/trend";
import { wearForecast } from "../lib/check/wear";
import { earliest, outlook, parseForecast, upcoming } from "../lib/weather";
import { describe, expect, it } from "vitest";
import { GET } from "../app/calendar/route";
import { addMonth, daysUntil, nextCheck, parseDate } from "../lib/check/dates";
import { gradeOf, needsGauge } from "../lib/check/grade";
import { fromCsv, markReplaced, mergeLogs, toCsv, undoReplaced } from "../lib/check/log";
import { shopMemo } from "../lib/check/memo";
import { addReading, changeText, parseLog, shallowest, wheelStates, type Log, type Reading } from "../lib/check/history";

const r = (wheel: Reading["wheel"], mm: number, date: string): Reading => ({ wheel, mm, date });
const log = (readings: Reading[], replaced: Log["replaced"] = []): Log => ({ readings, replaced });

it.each([[4, "enough"], [3.9, "snow"], [3, "snow"], [2.9, "soon"], [1.6, "soon"], [1.5, "now"], [0, "now"]])("%f mm → %s", (mm, id) => {
  expect(gradeOf(mm).id).toBe(id);
});

it("3mm 근처와 그보다 얕으면 게이지 확인을 권한다", () => {
  expect([1, 3, 3.5, 3.6].map(needsGauge)).toEqual([true, true, true, false]);
});

describe("점검일", () => {
  it("한 달 뒤가 없는 날이면 그 달 마지막 날로 한다", () => {
    expect(addMonth("2027-01-31")).toBe("2027-02-28");
    expect(addMonth("2026-12-28")).toBe("2027-01-28");
  });
  it("교체 구간이면 2주 뒤로 잡는다", () => {
    expect(nextCheck("2026-12-28", "soon")).toBe("2027-01-11");
    expect(nextCheck("2026-12-28", "enough")).toBe("2027-01-28");
  });
  it("없는 날짜를 거른다", () => {
    expect(parseDate("2027-02-30")).toBeNull();
    expect(parseDate("2027-2-3")).toBeNull();
  });
  it("달력 파일을 주고, 잘못된 날짜는 400으로 답한다", async () => {
    const ok = GET(new Request("http://x/calendar?date=2026-12-31"));
    expect(ok.headers.get("content-type")).toContain("text/calendar");
    const body = await ok.text();
    expect(body).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n");
    expect(body).toMatch(/DTSTAMP:\d{8}T\d{6}Z/);
    expect(GET(new Request("http://x/calendar?date=1%0D%0AX:1")).status).toBe(400);
    expect(GET(new Request("http://x/calendar")).status).toBe(400);
    const snow = await GET(new Request("http://x/calendar?date=2026-12-31&for=snow")).text();
    expect(snow).toContain("SUMMARY:내일 눈 예보, 타이어 홈 깊이 재기\r\n");
    expect(snow).toContain("UID:tire-snow-2026-12-31@");
  });
});

describe("측정 기록", () => {
  it("같은 날 다시 재면 바꾸고, 지난 점검은 비교에 쓴다", () => {
    let h = [r("앞 왼쪽", 4.4, "2026-11-28"), r("뒤 왼쪽", 5, "2026-11-28")];
    h = addReading(addReading(h, r("앞 왼쪽", 9, "2026-12-28")), r("앞 왼쪽", 3.6, "2026-12-28"));
    const [front, , back] = wheelStates(log(h));
    expect(front).toMatchObject({ current: { mm: 3.6 }, previous: { mm: 4.4 } });
    expect(back).toMatchObject({ current: null, previous: { mm: 5 } });
    expect(shallowest(wheelStates(log(h)))?.mm).toBe(3.6);
  });
  it("밤 12시를 넘겨 재도 한 번의 점검으로 본다", () => {
    const s = wheelStates(log([r("앞 왼쪽", 2, "2026-12-31"), r("앞 오른쪽", 5, "2027-01-01")]));
    expect(shallowest(s)?.wheel).toBe("앞 왼쪽");
  });
  it("기록이 없으면 비어 있다", () => {
    expect(shallowest(wheelStates(log([])))).toBeNull();
    expect(parseLog("깨짐", null)).toEqual({ readings: [], replaced: [] });
    expect(parseLog('[{"wheel":"앞 왼쪽","mm":3,"date":"2026-13-01"},{"wheel":"지붕","mm":3,"date":"2026-12-01"}]', '[{"wheel":"앞 왼쪽"}]')).toEqual({ readings: [], replaced: [] });
  });
  it("차이를 말로 바꾸고, 작은 차이는 오차일 수 있다고 알린다", () => {
    expect(changeText(3.6, 4)).toBe("지난번보다 0.4mm 줄었습니다. 측정 오차일 수 있습니다.");
    expect(changeText(3, 4)).toBe("지난번보다 1.0mm 줄었습니다.");
    expect(changeText(4, 4)).toBe("지난번과 같습니다.");
    expect(changeText(7, 3)).toContain("다시 재 보세요");
  });
});

it("다음 점검까지 남은 날을 센다", () => {
  expect(daysUntil("2026-12-30", "2027-01-13")).toBe(14);
  expect(daysUntil("2027-01-02", "2027-01-01")).toBe(-1);
});

it("가게에 보낼 글에는 잰 바퀴만 적는다", () => {
  const memo = shopMemo(wheelStates(log([{ wheel: "뒤 왼쪽", mm: 2.6, date: "2026-12-30" }])));
  expect(memo).toContain("뒤 왼쪽 2.6mm");
  expect(memo).not.toContain("앞 왼쪽");
});

describe("3mm가 되는 날", () => {
  const at = (before: number, now: number) => wheelStates(log([{ wheel: "뒤 왼쪽", mm: before, date: "2026-10-01" }, { wheel: "뒤 왼쪽", mm: now, date: "2026-12-30" }]));
  it("닳은 속도로 어림한다", () => expect(wearForecast(at(5, 4))).toEqual({ wheel: "뒤 왼쪽", date: "2027-03-30", days: 90 }));
  it.each([["오차 안", 4.5, 4], ["이미 3mm 이하", 4, 3], ["깊어짐", 4, 5], ["1년보다 멂", 8, 7.2]])("알 수 없음: %s", (_, before, now) => expect(wearForecast(at(before, now))).toBeNull());
  it("한 번만 쟀으면 알 수 없다", () => expect(wearForecast(wheelStates(log([{ wheel: "뒤 왼쪽", mm: 4, date: "2026-12-30" }])))).toBeNull());
});

describe("지역 예보", () => {
  it("눈이 가장 먼저 오는 날의 지역을 많이 오는 곳부터 고르고, 지난 날은 뺀다", () => {
    const snow = { a: { date: "2027-01-02", snow: 3 }, b: { date: "2027-01-01", snow: 1 }, c: { date: "2027-01-01", snow: 2 } };
    expect(earliest(snow)).toEqual({ date: "2027-01-01", slugs: ["c", "b"] });
    expect(earliest(upcoming(snow, "2027-01-02"))).toEqual({ date: "2027-01-02", slugs: ["a"] });
    expect(earliest(upcoming(snow, "2027-01-03"))).toBeNull();
  });
  const body = (min: unknown[], snow: unknown[]) => ({ daily: { time: ["2026-12-30", "2026-12-31"], temperature_2m_min: min, snowfall_sum: snow } });
  it("눈 오는 첫날과 가장 추운 날을 고른다", () => {
    expect(outlook(parseForecast(body([-3, -9], [0.1, 1.5]))!)).toEqual({ light: true, snow: { date: "2026-12-31", min: -9, snow: 1.5 }, coldest: { date: "2026-12-31", min: -9, snow: 1.5 }, allCold: true });
    expect(outlook(parseForecast(body([8, 2], [0, 0]))!)).toMatchObject({ snow: null, light: false, allCold: false });
    expect(outlook(parseForecast(body([-1, -2], [0, 0.3]))!)).toMatchObject({ snow: null, light: true });
  });
  it("모양이 다르면 받지 못한 것으로 본다", () => {
    for (const bad of [null, {}, { daily: { time: [] } }, body([null, 1], [0, 0]), body([1], [0, 0])]) expect(parseForecast(bad)).toBeNull();
  });
});

describe("타이어 교체와 보관", () => {
  const W = "뒤 왼쪽";
  const old = log([r(W, 4, "2026-06-01"), r(W, 2.6, "2026-12-27")]);
  it("교체하면 앞 타이어의 값은 비교와 예상에서 뺀다", () => {
    const next = markReplaced(old, W, "2026-12-28");
    expect(wheelStates(next)[2]).toMatchObject({ current: null, previous: null, first: null });
    const measured = { ...next, readings: addReading(next.readings, { ...r(W, 7.8, "2026-12-28"), tire: 1 }) };
    expect(wheelStates(measured)[2]).toMatchObject({ current: { mm: 7.8 }, previous: null });
    expect(tireLines(measured, W).map((l) => l.map((x) => x.mm))).toEqual([[4, 2.6], [7.8]]);
  });
  it("먼저 재고 나중에 표시해도, 바꾼 날부터 깊어진 값은 새 타이어로 옮기고 취소하면 되돌린다", () => {
    const late = log([...old.readings, r(W, 7.9, "2026-12-28"), r(W, 7.7, "2026-12-30")]);
    const marked = markReplaced(late, W, "2026-12-28");
    expect(tireLines(marked, W).map((l) => l.map((x) => x.mm))).toEqual([[4, 2.6], [7.9, 7.7]]);
    expect(tireLines(markReplaced(old, W, "2026-12-27"), W).map((l) => l.length)).toEqual([2, 0]);
    expect(tireLines(undoReplaced(marked, W), W)[0]).toHaveLength(4);
  });
  it("파일로 보관했다가 그대로 되살린다", () => {
    const full = markReplaced(log([...old.readings, r("앞 왼쪽", 5, "2026-12-27"), r(W, 7.9, "2026-12-28")]), W, "2026-12-28");
    const back = fromCsv(toCsv(full))!;
    expect(back.skipped).toBe(0);
    expect(toCsv(back.log)).toBe(toCsv(full));
    expect(toCsv(mergeLogs(log([]), back.log))).toBe(toCsv(full));
    expect(toCsv(mergeLogs(full, back.log))).toBe(toCsv(full));
  });
  it("합칠 때 지금 기록을 남기고, 한쪽에만 있는 교체도 지킨다", () => {
    const now = log([r(W, 7.5, "2027-01-20"), r(W, 2.7, "2026-12-27")]);
    const merged = mergeLogs(now, markReplaced(old, W, "2026-12-28"));
    expect(tireLines(merged, W).map((l) => l.map((x) => x.mm))).toEqual([[4, 2.7], [7.5]]);
  });
  it("다른 파일은 받지 않고, 읽지 못한 줄을 센다", () => {
    expect(fromCsv("이름,값\n가,1")).toBeNull();
    expect(fromCsv("")).toBeNull();
    expect(fromCsv("2026-12-27,뒤 왼쪽,2.6\n2026-12-27,뒤 왼쪽,\n2026-13-01,뒤 왼쪽,3")).toMatchObject({ skipped: 2, log: { readings: [{ mm: 2.6 }] } });
  });
});

describe("추이", () => {
  const W = "뒤 왼쪽";
  it.each([
    [[5, 4], "90일 동안 1.0mm 줄었습니다. 이 속도면 3월 30일쯤 3mm"],
    [[4.3, 4], "측정 오차 안이라"],
    [[4, 6], "타이어를 바꿨다면"],
    [[4], "한 번 쟀습니다"],
    [[], "아직 재지 않은"],
  ])("%j", (mm, text) => {
    expect(trendText(log(mm.map((x, i) => r(W, x, ["2026-10-01", "2026-12-30"][i]))), W)).toContain(text);
  });
  it("좌우 차이는 두 값의 오차를 넘을 때만 알린다", () => {
    const at = (a: number, b: number) => sideGap(log([r("앞 왼쪽", a, "2026-12-30"), r("앞 오른쪽", b, "2026-12-30")]));
    expect(at(4, 5)).toBeNull();
    expect(at(5.2, 4)).toEqual({ shallow: "앞 오른쪽", deep: "앞 왼쪽", mm: 1.2 });
    const oneNew = log([{ ...r("앞 왼쪽", 7.6, "2026-12-30"), tire: 1 }, r("앞 오른쪽", 4, "2026-12-30")], [{ wheel: "앞 왼쪽", date: "2026-12-29" }]);
    expect(sideGap(oneNew)).toBeNull();
  });
});
