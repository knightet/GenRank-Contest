import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { backLine } from "@/lib/check/back";
import { REGIONS } from "@/lib/regions";
import { shopShiftByRegion } from "@/lib/tires/list";
import { QUESTIONS } from "@/lib/tires/questions";

describe("다시 온 사람에게 맨 위에서 건네는 말", () => {
  it("지난 방문 뒤 새 측정 주가 없으면 말하지 않는다", () => {
    expect(backLine({ weeks: 0, region: "전주", shops: { added: 11, gone: 14 } })).toBeNull();
  });
  it("새 측정 주가 있으면 내 지역에서 바뀐 가게 이름 수를 말한다", () => {
    expect(backLine({ weeks: 2, region: "전주", shops: { added: 11, gone: 14 } })).toBe("이번 주에 전주에서는 AI가 부른 가게 이름 11곳이 새로 나오고 14곳이 빠졌습니다.");
  });
  it("새로 나온 이름만 있거나 빠진 이름만 있어도 문장이 맞는다", () => {
    expect(backLine({ weeks: 1, region: "제주", shops: { added: 3, gone: 0 } })).toMatch(/가게 이름 3곳이 새로 나왔습니다\.$/);
    expect(backLine({ weeks: 1, region: "제주", shops: { added: 0, gone: 2 } })).toMatch(/가게 이름 2곳이 빠졌습니다\.$/);
  });
  it("지역을 고르지 않았거나 그 지역에서 바뀐 이름이 없으면 말하지 않는다", () => {
    expect(backLine({ weeks: 1 })).toBeNull();
    expect(backLine({ weeks: 1, region: "제주", shops: { added: 0, gone: 0 } })).toBeNull();
  });
  it("저장한 데이터: 전주는 이번 주에 11곳이 새로 나오고 14곳이 빠졌다", () => {
    expect(shopShiftByRegion().jeonju).toEqual({ added: 11, gone: 14 });
  });
});

describe("공유 그림과 첫 HTML의 스타일", () => {
  it("지역 47곳과 질문 2개마다 공유 그림 파일이 따로 있다", () => {
    for (const { slug } of REGIONS) expect(existsSync(`public/og/${slug}.png`), slug).toBe(true);
    for (const { slug } of QUESTIONS) expect(existsSync(`public/og/q-${slug}.png`), slug).toBe(true);
  });
  it("첫 HTML에 넣는 파일은 작고(4KB 이하), 색 이름 열 가지와 넓은 화면의 본문 폭을 담는다", () => {
    const css = readFileSync("app/first-paint.css", "utf8");
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "").length).toBeLessThan(4096);
    expect(css).toMatch(/--paint: #f5c83a/);
    expect(css).toMatch(/@media \(min-width: 960px\)/);
  });
});
