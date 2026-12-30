import { describe, expect, it } from "vitest";
import { toQuestionRecord, type QuestionResults } from "../lib/genrank/toQuestionRecord";
import { classify, matchedSentences } from "../lib/tires/classify";
import { compareDepth, replacementCriteria } from "../lib/tires/criteria";
import { nearestRegion, REGIONS } from "../lib/regions";
import { kakaoMapUrl } from "../lib/tires/maps";
import { changedMinds, depthByWeek, evidence, quietPeriod, saidInstead, WINTER_SLUG } from "../lib/tires/findings";
import { appMentions, nameSpread } from "../lib/tires/spread";
import { hasPage, regionShops, shopHistory } from "../lib/tires/shops";
import { loadStatus, onlyQuestion } from "../lib/tires/store";
import { tallyAnswers } from "../lib/tires/tally";
import type { AnswerRecord, ShopWeek, WeekFile } from "../lib/tires/types";

const answer = (service: string, names: string[], extra: Partial<AnswerRecord> = {}): AnswerRecord => ({
  serviceId: service, service, criteria: false, method: false, wear: false, pressure: false, replaceMm: null, replaceHalf: false, quote: null, temperature: false, temperatureQuote: null, names, ...extra,
});
const week = (date: string, answers: AnswerRecord[]): WeekFile => ({
  week: date, collectedAt: "", source: "GenRank.com", questions: [{ slug: "auto-tires-best-winter-tires", text: "전국 질문", answers, brands: {} }],
});
const shopWeek = (date: string, answers: { service: string; names: string[] }[], brands = {}): ShopWeek => ({ week: date, answers, brands });
const said = (service: string, ...names: string[]) => ({ service, names });

describe("classify", () => {
  it.each(["홈 깊이가 3mm 이하면 교체", "트레드 깊이를 보세요", "1.6 mm에 닿기 전에", "마모한계선 확인"])("교체 기준: %s", (t) => {
    expect(classify(t).criteria).toBe(true);
  });
  it.each(["225mm 폭 타이어", "205/55R16", "1.6 터보 차량", "겨울에 좋은 타이어"])("교체 기준이 아님: %s", (t) => {
    expect(classify(t).criteria).toBe(false);
  });
  it("재는 방법에 가격과 공기압 게이지를 넣지 않는다", () => {
    expect(classify("100원 동전을 꽂아 보세요").method).toBe(true);
    expect(classify("깊이 게이지로 재세요").method).toBe(true);
    expect(classify("개당 85,100원").method).toBe(false);
    expect(classify("공기압 게이지로 확인")).toMatchObject({ criteria: false, method: false, pressure: true });
  });
  it.each([
    ["트레드 깊이 확인: 3mm 이하이면 교체 권장", 3, false],
    ["타이어의 법정 트레드 한계는 1.6mm이며, 안전을 위해 3mm 이상일 때 교체를 검토하세요.", 3, false],
    ["트레드 마모 한계선인 **1.6밀리미터에 도달하기 전에 교체**해야 합니다.", 1.6, false],
    ["새 타이어의 홈 깊이는 보통 약 10/32~11/32인치 수준입니다. 트레드가 4/32인치까지 닳으면 교체를 고려하세요.", 3.2, false],
    ["새 타이어의 홈 깊이는 8mm가 기준입니다.", null, false],
    ["트레드 홈 깊이가 50% 이하로 줄어들면 성능이 떨어집니다.", null, true],
    ["사이프와 홈이 더 많아 접지력이 최대 50% 높아집니다.", null, false],
    ["마모 한계선이 지나치지 않았는지 보세요.", null, false],
    ["눈이 3mm 쌓이면 도로가 미끄럽습니다.", null, false],
  ])("교체 기준 숫자: %s", (text, replaceMm, replaceHalf) => {
    expect(classify(text)).toMatchObject({ replaceMm, replaceHalf });
  });
  it("링크 주소는 세지 않는다", () => {
    expect(classify("[안내](https://a.kr/게이지-3mm) https://b.kr/동전").method).toBe(false);
    expect(matchedSentences("좋습니다. 홈 깊이는 3mm가 기준입니다.\n끝")).toEqual(["홈 깊이는 3mm가 기준입니다."]);
  });
});

it("답변이 없는 칸은 빼고, 원문은 남기지 않는다", () => {
  const res: QuestionResults = {
    question: { slug: "q", text: "질문" },
    week_start: "2026-12-20",
    models: [{ model_id: "a", name: "가 AI" }],
    responses: [
      { model_id: "a", status: "ok", response_text: "홈 깊이 비밀문장", entities: [{ name: "가게", slug: "shop" }, { name: "가게", slug: "shop" }] },
      { model_id: "b", status: "empty", response_text: "", entities: [] },
      { model_id: "c", status: "ok", response_text: null, entities: null },
    ],
  };
  const record = toQuestionRecord(res);
  expect(record.answers).toEqual([answer("가 AI", ["가게"], { serviceId: "a", criteria: true })]);
  expect(record.brands).toEqual({ 가게: "shop" });
  expect(JSON.stringify(record)).not.toContain("비밀문장");
});

describe("지역 가게", () => {
  it("띄어쓰기만 다른 이름을 합치고, 가게가 아닌 이름을 빼고, 이름순으로 놓는다", () => {
    const shops = regionShops([shopWeek("2026-12-20", [said("나", "하늘 타이어", "다나와"), said("가", "하늘타이어", "부산 강 타이어")], { "하늘 타이어": "sky-busan" })], "부산");
    expect(shops.map((s) => s.name)).toEqual(["부산 강 타이어", "하늘 타이어"]);
    expect(shops[1]).toMatchObject({ services: ["가", "나"], answers: 2, mapQuery: "부산 하늘 타이어", brand: "sky-busan" });
    expect(shops[0].mapQuery).toBe("부산 강 타이어");
    expect(shops.map(hasPage)).toEqual([false, true]);
  });
  it("한 AI만 말한 이름과 매주 나온 이름을 센다", () => {
    const shops = regionShops([shopWeek("2026-12-20", [said("가", "하늘 타이어", "강 타이어"), said("나", "하늘타이어")]), shopWeek("2026-12-13", [said("가", "하늘 타이어")])], "부산");
    expect(shops.find((s) => s.name === "강 타이어")?.weeks).toEqual([false, true]);
    expect(nameSpread(shops)).toEqual({ names: 2, single: 1, everyWeek: 1, byServices: [1, 1] });
  });
  it("AI마다 앱 이름이 나온 답변을 센다", () => {
    expect(appMentions([shopWeek("2026-12-20", [said("가", "강 타이어"), said("나", "다나와", "네이버 예약")]), shopWeek("2026-12-13", [said("나", "강 타이어")])])).toEqual([{ service: "나", total: 2, apps: 1 }, { service: "가", total: 1, apps: 0 }]);
  });
  it("고른 자리에서 가장 가까운 지역을 찾는다", () => {
    for (const r of REGIONS) expect(nearestRegion(r.lat, r.lon)?.slug).toBe(r.slug);
    expect(nearestRegion(36.37, 127.36)?.name).toBe("대전");
    expect(nearestRegion(35.68, 139.76)).toBeNull();
  });
  it("지도에서 두 지역이 같은 칸을 쓰지 않는다", () => {
    expect(new Set(REGIONS.map((r) => `${r.col},${r.row}`)).size).toBe(REGIONS.length);
  });
  it("지도 주소에 넣을 글자를 바꿔 쓴다", () => {
    expect(kakaoMapUrl("대전 A/B")).toBe("https://map.kakao.com/link/search/%EB%8C%80%EC%A0%84%20A%2FB");
  });
});

it("서비스별 합이 전체와 같다", () => {
  const t = tallyAnswers([week("2026-12-20", [answer("가", [], { criteria: true }), answer("나", [], { method: true })]), week("2026-12-13", [answer("가", [])])]);
  expect(t.all).toEqual({ total: 3, criteria: 1, method: 1, pressure: 0 });
  expect(t.byService.reduce((n, s) => n + s.tally.total, 0)).toBe(3);
  expect(tallyAnswers([]).all.total).toBe(0);
});

it("앱과 지점 없는 체인 이름은 빼고, 지점은 남긴다. 지도 검색어에서 괄호 설명을 뺀다", () => {
  const shops = regionShops([shopWeek("2026-12-20", [said("가", "마이클", "티스테이션", "티스테이션 노은점", "올마이티 대전점 (대덕구 목상동)")])], "대전");
  expect(shops.map((s) => s.mapQuery)).toEqual(["올마이티 대전점", "대전 티스테이션 노은점"]);
});

it("가게마다 어느 주에 어느 AI가 불렀는지 센다", () => {
  const weeks = [shopWeek("2026-12-20", [said("가", "하늘 타이어")]), shopWeek("2026-12-13", [said("가", "강 타이어"), said("나", "하늘타이어")]), shopWeek("2026-12-06", [])];
  expect(shopHistory(weeks, "하늘 타이어")).toEqual([{ week: "2026-12-20", services: ["가"] }, { week: "2026-12-13", services: ["나"] }, { week: "2026-12-06", services: [] }]);
});

it("없는 질문과 없는 수집 기록은 빈 값으로 돌려준다", () => {
  expect(onlyQuestion([week("2026-12-20", [answer("가", [])])], "없는-질문")).toEqual([]);
  expect(loadStatus("없는/status.json")).toBeNull();
});

describe("교체 기준 비교", () => {
  const weeks = [
    week("2026-12-20", [answer("가", [], { replaceMm: 3 }), answer("나", [], { replaceMm: 1.6 }), answer("다", [], { replaceHalf: true })]),
    week("2026-12-13", [answer("가", [], { replaceMm: 3 }), answer("나", [], { replaceMm: 4 }), answer("라", [])]),
  ];
  const criteria = replacementCriteria(weeks);
  it("기준이 깊은 것부터 묶고 절반은 맨 뒤에 둔다", () => {
    expect(criteria.map((c) => [c.mm, c.answers])).toEqual([[4, 1], [3, 2], [1.6, 1], [null, 1]]);
    expect(criteria[1].services).toEqual([{ name: "가", answers: 2 }]);
  });
  it("기준과 같은 깊이는 교체로 세고, 절반 기준은 뺀다", () => {
    expect(compareDepth(criteria, 3)).toEqual({ total: 4, replace: 3, notYet: 1 });
    expect(compareDepth(criteria, 5)).toEqual({ total: 4, replace: 0, notYet: 4 });
    expect(compareDepth([], 3)).toEqual({ total: 0, replace: 0, notYet: 0 });
  });
});

describe("답변에서 찾은 사실", () => {
  const said = (mm: number) => ({ criteria: true, replaceMm: mm, quote: `${mm}mm에서 교체` });
  const weeks = [
    week("2026-12-20", [answer("가", []), answer("나", [])]),
    week("2026-12-13", [answer("가", [], { temperature: true }), answer("나", [])]),
    week("2026-12-06", [answer("가", [], said(4)), answer("나", []), answer("옛 AI", [], said(3))]),
    week("2026-11-29", [answer("가", [], said(1.6)), answer("옛 AI", [], said(3))]),
  ];
  it("오래된 주부터 세고, 최근에 0편이 이어진 기간을 찾는다", () => {
    expect(depthByWeek(weeks).map((c) => c.depth)).toEqual([2, 2, 0, 0]);
    expect(quietPeriod(weeks)).toMatchObject({
      from: "2026-12-13",
      quiet: { weeks: 2, total: 4, depth: 0 },
      before: { weeks: 2, total: 5, depth: 4 },
      sameServices: { total: 3, depth: 2 },
    });
  });
  it("0편이 한 주뿐이거나 처음부터 0편이면 사라졌다고 하지 않는다", () => {
    expect(quietPeriod(weeks.slice(1))).toBeNull();
    expect(quietPeriod(weeks.slice(0, 2))).toBeNull();
    expect(quietPeriod([])).toBeNull();
  });
  it("대신 말한 것은 겨울 질문에서만 센다", () => {
    const winter = weeks.map((w) => ({ ...w, questions: w.questions.map((q) => ({ ...q, slug: WINTER_SLUG })) }));
    expect(quietPeriod(winter)!.winter).toEqual({ total: 4, temperature: 1, pressure: 0 });
    expect(quietPeriod(weeks)!.winter.total).toBe(0);
  });
  it("같은 AI가 숫자를 바꾼 경우만 고른다", () => {
    expect(evidence(weeks)[0]).toMatchObject({ week: "2026-12-06", service: "가", mm: 4 });
    expect(changedMinds(weeks).map((c) => [c.service, c.first.mm, c.last.mm])).toEqual([["가", 1.6, 4]]);
  });
  it("근거 문장은 기준을 말한 한 문장만, 기호를 지우고 줄여서 남긴다", () => {
    expect(classify("좋은 타이어입니다.\n- **트레드 깊이 확인:** 3mm 이하이면 교체 권장 1").quote).toBe("트레드 깊이 확인: 3mm 이하이면 교체 권장");
    expect(classify("좋은 타이어입니다.").quote).toBeNull();
    expect(classify("홈 깊이가 3mm 이하이면 교체 " + "가".repeat(200)).quote!.length).toBeLessThanOrEqual(111);
  });
});

it("마모를 확인하라는 말과 마모 이야기를 구분한다", () => {
  expect(classify("- 마모도 확인: 다시 끼울 때는 트레드 마모 상태를 먼저 확인하세요.")).toMatchObject({ wear: true, criteria: false });
  expect(classify("핸들링이나 마모는 제품별로 확인해야 합니다.").wear).toBe(false);
  expect(classify("따뜻한 날에는 마모가 빨라집니다. 규격을 확인하세요.").wear).toBe(false);
});

it("깊이를 말하지 않은 주에 대신 한 말은 겨울 질문에서 AI마다 최근 하나씩 고른다", () => {
  const said = (q: string) => ({ temperature: true, temperatureQuote: q });
  const weeks = [week("2026-12-20", [answer("가", [], said("새 말"))]), week("2026-12-13", [answer("가", [], said("옛 말")), answer("나", [], said("나의 말"))]), week("2026-11-29", [answer("다", [], said("전에 한 말"))])];
  expect(saidInstead(weeks, "2026-12-06")).toEqual([]);
  const winter = weeks.map((w) => ({ ...w, questions: w.questions.map((q) => ({ ...q, slug: WINTER_SLUG })) }));
  expect(saidInstead(winter, "2026-12-06").map((s) => s.quote)).toEqual(["새 말", "나의 말"]);
  expect(classify("7도에서도 부드럽습니다. 7도가 되면 교체하세요.").temperatureQuote).toBe("7도가 되면 교체하세요.");
  expect(classify("좋습니다. **영상 7도 이하**에서 바꾸세요.").temperatureQuote).toBe("영상 7도 이하에서 바꾸세요.");
});
