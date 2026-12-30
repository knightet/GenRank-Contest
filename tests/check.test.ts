import { describe, expect, it } from "vitest";
import { GET } from "../app/calendar/route";
import { addMonth, daysUntil, nextCheck, parseDate } from "../lib/check/dates";
import { gradeOf, needsGauge } from "../lib/check/grade";
import { shopMemo } from "../lib/check/memo";
import { addReading, changeText, parseHistory, shallowest, wheelStates, type Reading } from "../lib/check/history";

const r = (wheel: Reading["wheel"], mm: number, date: string): Reading => ({ wheel, mm, date });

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
  });
});

describe("측정 기록", () => {
  it("같은 날 다시 재면 바꾸고, 지난 점검은 비교에 쓴다", () => {
    let h = [r("앞 왼쪽", 4.4, "2026-11-28"), r("뒤 왼쪽", 5, "2026-11-28")];
    h = addReading(addReading(h, r("앞 왼쪽", 9, "2026-12-28")), r("앞 왼쪽", 3.6, "2026-12-28"));
    const [front, , back] = wheelStates(h);
    expect(front).toMatchObject({ current: { mm: 3.6 }, previous: { mm: 4.4 } });
    expect(back).toMatchObject({ current: null, previous: { mm: 5 } });
    expect(shallowest(wheelStates(h))?.mm).toBe(3.6);
  });
  it("밤 12시를 넘겨 재도 한 번의 점검으로 본다", () => {
    const s = wheelStates([r("앞 왼쪽", 2, "2026-12-31"), r("앞 오른쪽", 5, "2027-01-01")]);
    expect(shallowest(s)?.wheel).toBe("앞 왼쪽");
  });
  it("기록이 없으면 비어 있다", () => {
    expect(shallowest(wheelStates([]))).toBeNull();
    expect(parseHistory("깨짐")).toEqual([]);
    expect(parseHistory('[{"wheel":"앞 왼쪽","mm":3,"date":"2026-13-01"},{"wheel":"지붕","mm":3,"date":"2026-12-01"}]')).toEqual([]);
  });
  it("차이를 말로 바꾸고, 작은 차이는 오차일 수 있다고 알린다", () => {
    expect(changeText(3.6, 4)).toBe("지난번보다 0.4mm 줄었어요. 측정 오차일 수 있어요.");
    expect(changeText(3, 4)).toBe("지난번보다 1.0mm 줄었어요.");
    expect(changeText(4, 4)).toBe("지난번과 같아요.");
    expect(changeText(7, 3)).toContain("다시 재 보세요");
  });
});

it("다음 점검까지 남은 날을 센다", () => {
  expect(daysUntil("2026-12-30", "2027-01-13")).toBe(14);
  expect(daysUntil("2027-01-02", "2027-01-01")).toBe(-1);
});

it("가게에 보낼 글에는 잰 바퀴만 적는다", () => {
  const memo = shopMemo(wheelStates([{ wheel: "뒤 왼쪽", mm: 2.6, date: "2026-12-30" }]));
  expect(memo).toContain("뒤 왼쪽 2.6mm");
  expect(memo).not.toContain("앞 왼쪽");
});
