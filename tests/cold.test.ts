import { describe, expect, it } from "vitest";
import { coldDates, coldSpread, coldSteps, coldText, parseMeans, seasonStart } from "../lib/cold";
import { COLD } from "../lib/coldFile";
import { REGIONS, regionNames } from "../lib/regions";
import { periodIn, sevenSaid } from "../lib/tires/seven";
import { loadWeeks } from "../lib/tires/store";

const days = (...means: number[]) => means.map((mean, i) => ({ date: `2026-11-${String(i + 1).padStart(2, "0")}`, mean }));

describe("7도 밑으로 내려간 날", () => {
  it("처음 내려간 날과 7일 내내 이어진 첫날을 따로 찾는다", () => {
    expect(coldDates(days(9, 6.9, 8, 7, 6, 5, 4, 3, 2, 1, 0))).toEqual({ first: "2026-11-02", stay: "2026-11-05" });
  });
  it("7도는 밑이 아니고, 이어진 날이 7일이 안 되면 아직이다", () => {
    expect(coldDates(days(7, 7, 6, 5, 4, 3, 2, 1))).toEqual({ first: "2026-11-03", stay: null });
    expect(coldDates(days(12, 9, 7.1))).toEqual({ first: null, stay: null });
  });
  it("철은 9월 1일부터 센다", () => {
    expect(seasonStart("2026-12-30")).toBe("2026-09-01");
    expect(seasonStart("2027-01-11")).toBe("2026-09-01");
    expect(seasonStart("2027-09-01")).toBe("2027-09-01");
  });
  it("아직 기록이 없는 끝의 날은 잘라 내고, 가운데가 비면 받지 못한 것으로 본다", () => {
    expect(parseMeans({ daily: { time: ["a", "b", "c"], temperature_2m_mean: [1, 2, null] } })).toEqual([{ date: "a", mean: 1 }, { date: "b", mean: 2 }]);
    expect(parseMeans({ daily: { time: ["a", "b", "c"], temperature_2m_mean: [1, null, 3] } })).toBeNull();
    expect(parseMeans({ daily: { time: [], temperature_2m_mean: [] } })).toBeNull();
    expect(parseMeans(null)).toBeNull();
  });
  it("가장 이른 곳과 늦은 곳, 밝기 단계", () => {
    const regions = { a: { first: "2026-10-28", stay: null }, b: { first: "2026-11-07", stay: null }, c: { first: "2026-12-19", stay: null }, d: { first: "2026-10-28", stay: null }, e: { first: null, stay: null } };
    expect(coldSpread(regions)).toMatchObject({ earliest: { date: "2026-10-28", slugs: ["a", "d"] }, latest: { date: "2026-12-19", slugs: ["c"] }, notYet: 1 });
    expect(coldSteps(regions)).toEqual({ a: 0, b: 2, c: 3, d: 0, e: null });
    expect(coldSpread({ e: { first: null, stay: null } })).toBeNull();
  });
  it("지역의 날짜를 문장으로 쓴다", () => {
    expect(coldText("대전", { first: "2026-11-07", stay: "2026-11-19" }, "2026-12-30")).toBe("대전의 하루 평균 기온은 11월 7일에 처음 7도 밑으로 내려갔고, 11월 19일부터는 7일 내내 7도 밑이었습니다.");
    expect(coldText("진주", { first: "2026-11-19", stay: "2026-11-19" }, "2026-12-30")).toContain("그날부터 7일 내내");
    expect(coldText("제주", { first: "2026-12-19", stay: null }, "2026-12-30")).toBe("제주의 하루 평균 기온은 12월 19일에 처음 7도 밑으로 내려갔지만, 12월 30일까지 7일 내내 7도 밑인 적은 없습니다.");
    expect(coldText("어디", { first: null, stay: null }, "2026-12-30")).toContain("내려간 날이 없습니다");
  });
  it("저장한 기록에는 모든 지역이 있고 날짜 순서가 맞다", () => {
    expect(Object.keys(COLD.regions).sort()).toEqual(REGIONS.map((r) => r.slug).sort());
    for (const d of Object.values(COLD.regions)) if (d.first && d.stay) expect(d.stay >= d.first).toBe(true);
    expect(COLD.from <= COLD.to).toBe(true);
  });
  it("지역 이름은 셋부터 줄인다", () => {
    expect(regionNames(["daejeon", "jeju"])).toBe("대전, 제주");
    expect(regionNames(["daejeon", "jeju", "busan"])).toBe("대전, 제주 등 3곳");
  });
});

describe("AI가 7도와 함께 적은 시기", () => {
  it("끼는 철의 달만 읽고 이른 때와 늦은 때를 고른다", () => {
    expect(periodIn("평균 기온이 영상 7도 이하로 떨어지는 11월 중순~12월 초에 장착하고, 3월 중순 이후에 뺍니다")).toMatchObject({ from: { label: "11월 중순" }, to: { label: "12월 초" } });
    expect(periodIn("아침 기온이 7°C 이하로 떨어지는 10월 말~11월 사이가 적기")).toMatchObject({ from: { label: "10월 말" }, to: { label: "11월" } });
    expect(periodIn("보통 11월부터 3월까지 사용합니다")).toMatchObject({ from: { label: "11월" }, to: { label: "11월" } });
    expect(periodIn("기온 7°C 이하에서 고무가 굳습니다")).toBeNull();
    expect(periodIn("2011월")).toBeNull();
  });
  it("저장한 답변에서 센다", () => {
    const seven = sevenSaid(loadWeeks());
    expect(seven.said).toBeGreaterThan(0);
    expect(seven.said).toBeLessThanOrEqual(seven.total);
    expect(seven.periods.length).toBeLessThanOrEqual(seven.said);
    console.log(seven.total, seven.said, seven.periods.length, seven.earliest?.from.label, seven.earliest?.service, seven.latest?.from.label, seven.latest?.service, seven.end?.label);
  });
});

import { shareCard, shareText } from "../lib/check/share";
import { cardPxRange, CARD_SHORT_MM, depthOf, parseScale, scaleOf } from "../lib/measure/screen";
import type { WheelState } from "../lib/check/history";

describe("화면에 대고 재기", () => {
  it("카드 짧은 쪽에 맞춘 길이로 1mm의 화면 점을 구하고 mm로 바꾼다", () => {
    const scale = scaleOf(340);
    expect(scale).toBeCloseTo(340 / CARD_SHORT_MM, 6);
    expect(depthOf(scale * 3.2, scale)).toBe(3.2);
    expect(depthOf(0, scale)).toBe(0);
  });
  it("저장한 값이 없거나 휴대폰에서 나올 수 없는 크기면 다시 맞춘다", () => {
    expect(parseScale(null)).toBeNull();
    expect(parseScale("abc")).toBeNull();
    expect(parseScale("0")).toBeNull();
    expect(parseScale("40")).toBeNull();
    expect(parseScale("6.3")).toBe(6.3);
    const [min, max] = cardPxRange();
    expect(parseScale(String(scaleOf(min)))).not.toBeNull();
    expect(parseScale(String(scaleOf(max)))).not.toBeNull();
  });
});

describe("결과 보내기", () => {
  const state = (wheel: string, mm: number | null) => ({ wheel, current: mm === null ? null : { wheel, mm, date: "2026-12-30" }, previous: null, first: null }) as unknown as WheelState;
  it("잰 바퀴만 적고 가장 얕은 바퀴를 고른다", () => {
    const card = shareCard([state("앞 왼쪽", 4.6), state("앞 오른쪽", null), state("뒤 왼쪽", 2.6), state("뒤 오른쪽", null)], "곧 교체", "2026-12-30")!;
    expect(card.worst).toEqual({ wheel: "뒤 왼쪽", mm: 2.6 });
    const text = shareText(card, "https://example.test", "daejeon");
    expect(text).toContain("12월 30일에 타이어 홈 깊이를 재 봤어요.");
    expect(text).toContain("앞 왼쪽 4.6mm, 뒤 왼쪽 2.6mm");
    expect(text).not.toContain("앞 오른쪽");
    expect(text.split("\n").at(-1)).toBe("https://example.test/?region=daejeon");
    expect(shareText(card, "https://example.test", null).split("\n").at(-1)).toBe("https://example.test");
  });
  it("잰 바퀴가 없으면 보낼 것이 없다", () => {
    expect(shareCard([state("앞 왼쪽", null)], "넉넉함", "2026-12-30")).toBeNull();
  });
});

describe("눈 온 날", () => {
  it("1cm 이상 온 날만 세고, 기록이 빈 날과 to 뒤의 날은 뺀다", async () => {
    const { parseSnowDays } = await import("../lib/cold");
    expect(parseSnowDays({ daily: { time: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"], snowfall_sum: [0.9, 1, null, 3] } }, "2026-12-03")).toEqual(["2026-12-02"]);
    expect(parseSnowDays({ daily: { time: ["2026-12-01"] } }, "2026-12-03")).toBeNull();
  });
  it("기간 안에 눈이 온 지역 수와 날의 합을 센다. 주별로는 일요일부터 7일", async () => {
    const { snowBetween, snowByWeek } = await import("../lib/cold");
    const snow = { a: ["2026-12-06", "2026-12-12", "2026-12-13"], b: ["2026-12-12"], c: [] };
    expect(snowBetween(snow, "2026-12-06", "2026-12-12")).toEqual({ regions: 2, days: 3 });
    expect(snowByWeek(snow, ["2026-12-13", "2026-12-06"], "2026-12-13")).toEqual([{ week: "2026-12-06", days: 3 }, { week: "2026-12-13", days: 1 }]);
  });
  it("저장한 기록에는 47개 지역의 눈 온 날이 날짜 순으로, 기록 끝 날까지만 있다", () => {
    expect(Object.keys(COLD.snow!)).toHaveLength(47);
    for (const dates of Object.values(COLD.snow!)) expect(dates).toEqual([...dates].sort().filter((d) => d >= COLD.from && d <= COLD.to));
  });
});

it("내 지역에 눈 온 날을 문장으로 쓴다", async () => {
  const { snowText } = await import("../lib/cold");
  expect(snowText(["2026-11-20", "2026-12-31"], "2027-01-02")).toBe(" 눈이 1cm 넘게 온 날은 1월 2일까지 2번이고, 가장 최근은 12월 31일입니다.");
  expect(snowText([], "2027-01-02")).toBe(" 눈이 1cm 넘게 온 날은 1월 2일까지 없었습니다.");
  expect(snowText(undefined, "2027-01-02")).toBe("");
});
