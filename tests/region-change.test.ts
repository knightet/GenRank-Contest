import { describe, expect, it } from "vitest";
import { aiLine, shareCard, shareText } from "@/lib/check/share";
import type { WheelState } from "@/lib/check/history";
import { REGIONS } from "@/lib/regions";
import { compareDepth, votes, type Criterion } from "@/lib/tires/criteria";
import { shopChangeTotal, shopList } from "@/lib/tires/list";
import { shopChange } from "@/lib/tires/shops";
import type { ShopWeek } from "@/lib/tires/types";

const week = (date: string, ...names: string[][]): ShopWeek => ({ week: date, brands: {}, answers: names.map((n, i) => ({ service: `AI ${i + 1}`, names: n })) });

describe("지역 가게의 주간 변화", () => {
  it("새로 나온 이름, 빠진 이름, 두 주 모두 나온 수를 센다", () => {
    const change = shopChange([week("2026-12-27", ["가 타이어", "나 타이어"], ["다 타이어"]), week("2026-12-20", ["가 타이어", "라 타이어"])]);
    expect(change).toEqual({ week: "2026-12-27", before: "2026-12-20", added: ["나 타이어", "다 타이어"], gone: ["라 타이어"], kept: 1 });
  });

  it("띄어쓰기만 다른 이름은 같은 가게로 본다", () => {
    const change = shopChange([week("2026-12-27", ["가타이어"]), week("2026-12-20", ["가 타이어"])]);
    expect(change).toMatchObject({ added: [], gone: [], kept: 1 });
  });

  it("주가 뒤섞여 들어와도 가장 최근 두 주를 견준다", () => {
    const change = shopChange([week("2026-12-13", ["옛 타이어"]), week("2026-12-27", ["새 타이어"]), week("2026-12-20", ["가 타이어"])]);
    expect(change).toMatchObject({ week: "2026-12-27", before: "2026-12-20", added: ["새 타이어"], gone: ["가 타이어"] });
  });

  it("견줄 주가 없으면 말하지 않는다", () => {
    expect(shopChange([week("2026-12-27", ["가 타이어"])])).toBeNull();
    expect(shopChange([])).toBeNull();
  });

  it("저장해 둔 지역 데이터로도 센다", () => {
    const total = shopChangeTotal()!;
    expect(total.regions).toBe(REGIONS.length);
    expect(total.changed).toBeGreaterThan(0);
    expect(total.names).toBeGreaterThanOrEqual(total.added);
    const one = shopList(REGIONS[0]).change!;
    expect(one.week).toBe(total.week);
    expect(one.kept + one.added.length).toBeGreaterThan(0);
  });
});

describe("판정과 AI 기준", () => {
  const criteria: Criterion[] = [
    { mm: 4, answers: 1, services: [{ name: "가", answers: 1 }], example: null },
    { mm: 3, answers: 3, services: [{ name: "나", answers: 2 }, { name: "다", answers: 1 }], example: null },
    { mm: 1.6, answers: 2, services: [{ name: "라", answers: 2 }], example: null },
    { mm: null, answers: 4, services: [{ name: "마", answers: 4 }], example: null },
  ];

  it("숫자로 말한 답변을 한 편씩 늘어놓고, 편수는 견준 수와 같다", () => {
    const list = votes(criteria, 2.6);
    expect(list.map((v) => v.mm)).toEqual([4, 3, 3, 3, 1.6, 1.6]);
    const { total, replace } = compareDepth(criteria, 2.6);
    expect(list).toHaveLength(total);
    expect(list.filter((v) => v.replace)).toHaveLength(replace);
  });

  it("보내는 글과 그림에도 AI 기준을 적는다", () => {
    const state = (wheel: WheelState["wheel"], mm: number): WheelState => ({ wheel, current: { wheel, mm, date: "2026-12-30" }, previous: null, first: null });
    const card = shareCard([state("앞 왼쪽", 2.6)], "곧 교체", "2026-12-30", compareDepth(criteria, 2.6))!;
    expect(card.ai).toEqual({ total: 6, replace: 4, notYet: 2 });
    expect(aiLine(card.ai!)).toBe("AI 답변 6편 중 4편의 기준으로는 교체");
    expect(shareText(card, "https://example.test", null)).toContain("AI 답변 6편 중 4편의 기준으로는 교체였어요");
  });

  it("기준을 말한 답변이 없으면 적지 않는다", () => {
    const state: WheelState = { wheel: "앞 왼쪽", current: { wheel: "앞 왼쪽", mm: 2.6, date: "2026-12-30" }, previous: null, first: null };
    const card = shareCard([state], "곧 교체", "2026-12-30", compareDepth([], 2.6))!;
    expect(card.ai).toBeNull();
    expect(shareText(card, "https://example.test", null)).not.toContain("AI 답변");
  });
});
