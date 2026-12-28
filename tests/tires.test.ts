import { describe, expect, it } from "vitest";
import { toQuestionRecord, type QuestionResults } from "../lib/genrank/toQuestionRecord";
import { classify, matchedSentences } from "../lib/tires/classify";
import { DAEJEON_SLUG } from "../lib/tires/questions";
import { kakaoMapUrl } from "../lib/tires/maps";
import { daejeonShops } from "../lib/tires/shops";
import { tallyAnswers } from "../lib/tires/tally";
import type { AnswerRecord, WeekFile } from "../lib/tires/types";

const answer = (service: string, names: string[], extra: Partial<AnswerRecord> = {}): AnswerRecord => ({
  serviceId: service, service, criteria: false, method: false, pressure: false, names, ...extra,
});
const week = (date: string, answers: AnswerRecord[]): WeekFile => ({
  week: date, collectedAt: "", source: "GenRank.com", questions: [{ slug: DAEJEON_SLUG, text: "대전 질문", answers }],
});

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
    expect(classify("공기압 게이지로 확인")).toEqual({ criteria: false, method: false, pressure: true });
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
      { model_id: "a", status: "ok", response_text: "홈 깊이 비밀문장", entities: [{ name: "가게" }, { name: "가게" }] },
      { model_id: "b", status: "empty", response_text: "", entities: [] },
      { model_id: "c", status: "ok", response_text: null, entities: null },
    ],
  };
  const record = toQuestionRecord(res);
  expect(record.answers).toEqual([answer("가 AI", ["가게"], { serviceId: "a", criteria: true })]);
  expect(JSON.stringify(record)).not.toContain("비밀문장");
});

describe("daejeonShops", () => {
  it("띄어쓰기만 다른 이름을 합치고, 가게가 아닌 이름을 빼고, 이름순으로 놓는다", () => {
    const shops = daejeonShops([
      week("2026-12-20", [answer("나", ["하늘 타이어", "다나와"]), answer("가", ["하늘타이어", "대전 강 타이어"])]),
    ]);
    expect(shops.map((s) => s.name)).toEqual(["대전 강 타이어", "하늘 타이어"]);
    expect(shops[1]).toMatchObject({ services: ["가", "나"], answers: 2, mapQuery: "대전 하늘 타이어" });
    expect(shops[0].mapQuery).toBe("대전 강 타이어");
  });
  it("최근 4주만 본다", () => {
    const old = week("2026-11-22", [answer("가", ["옛 가게"])]);
    const empty = ["2026-12-20", "2026-12-13", "2026-12-06", "2026-11-29"].map((d) => week(d, []));
    expect(daejeonShops([...empty, old])).toEqual([]);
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
  const shops = daejeonShops([week("2026-12-20", [answer("가", ["마이클", "티스테이션", "티스테이션 노은점", "올마이티 대전점 (대덕구 목상동)"])])]);
  expect(shops.map((s) => s.mapQuery)).toEqual(["올마이티 대전점", "대전 티스테이션 노은점"]);
});
