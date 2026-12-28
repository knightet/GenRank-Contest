import { describe, expect, it } from "vitest";
import { parseRecords, summarize, toMarkdown, type TestRecord } from "../lib/measure/records";

const make = (diffs: number[]): TestRecord[] =>
  diffs.map((d, i) => ({ id: String(i), label: `타이어 ${i + 1}`, light: "낮", coinMm: 4 + d, gaugeMm: 4 }));
const fill = (n: number, d: number) => new Array<number>(n).fill(d);

describe("summarize", () => {
  it("10개를 채우기 전에는 판정하지 않는다", () => {
    expect(summarize(make(fill(9, 0))).verdict).toBe("collecting");
  });
  it("10개 중 8개가 0.5mm 안쪽이면 통과한다 (0.5 포함)", () => {
    expect(summarize(make([...fill(8, 0.5), 0.6, 0.6])).verdict).toBe("pass");
    expect(summarize(make([...fill(7, 0), ...fill(3, 0.6)])).verdict).toBe("fail");
  });
  it("1mm 넘게 어긋난 타이어가 4개면 10개 전이라도 멈춘다", () => {
    expect(summarize(make(fill(4, -1.1))).verdict).toBe("stop");
    expect(summarize(make(fill(4, 1))).far).toBe(0);
  });
});

it("표에 부호와 소수 한 자리를 적는다", () => {
  expect(toMarkdown(make([0.3])).split("\n")[2]).toBe("| 1 | 타이어 1 | 낮 | 4.3 | 4.0 | +0.3 |");
});

it("깨진 저장값은 버린다", () => {
  expect(parseRecords("{")).toEqual([]);
  expect(parseRecords('[null,{"id":"a"}]')).toEqual([]);
  expect(parseRecords(JSON.stringify(make([0])))).toHaveLength(1);
});
