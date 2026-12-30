import { describe, expect, it } from "vitest";
import { parseGrooves, wearPattern } from "@/lib/check/pattern";

describe("닳은 모양", () => {
  it("세 줄의 차이가 1mm를 넘지 않으면 고르다고 본다", () => {
    expect(wearPattern({ inner: 4.0, center: 4.6, outer: 5.0 }).id).toBe("even");
    expect(wearPattern({ inner: 3, center: 3, outer: 3 }).id).toBe("even");
  });

  it("가운데만 얕으면 공기압이 높았을 수 있다고 알린다", () => {
    const p = wearPattern({ inner: 4.5, center: 3.0, outer: 4.4 });
    expect(p.id).toBe("center");
    expect(p.cause).toContain("공기압이 높으면");
  });

  it("양쪽 가장자리가 얕으면 공기압이 낮았을 수 있다고 알린다", () => {
    const p = wearPattern({ inner: 2.8, center: 4.2, outer: 3.0 });
    expect(p.id).toBe("edges");
    expect(p.todo).toContain("채우세요");
  });

  it("한쪽만 얕으면 휠 정렬을 확인하라고 알린다", () => {
    expect(wearPattern({ inner: 2.6, center: 3.9, outer: 4.2 }).id).toBe("inner");
    const outer = wearPattern({ inner: 4.2, center: 3.6, outer: 2.9 });
    expect(outer.id).toBe("outer");
    expect(outer.todo).toContain("휠 정렬");
  });

  it("딱 1mm 차이는 오차로 보고, 1.1mm부터 알린다", () => {
    expect(wearPattern({ inner: 3.0, center: 3.5, outer: 4.0 }).id).toBe("even");
    expect(wearPattern({ inner: 3.0, center: 3.5, outer: 4.1 }).id).toBe("inner");
  });

  it("가장 얕은 곳을 알려 준다", () => {
    expect(wearPattern({ inner: 2.6, center: 3.9, outer: 4.2 }).shallowest).toEqual({ name: "안쪽", mm: 2.6 });
  });

  it("빈 칸이나 범위를 벗어난 값은 받지 않는다", () => {
    expect(parseGrooves({ inner: "2.6", center: "3.9", outer: "4.2" })).toEqual({ inner: 2.6, center: 3.9, outer: 4.2 });
    expect(parseGrooves({ inner: "", center: "3.9", outer: "4.2" })).toBeNull();
    expect(parseGrooves({ inner: "-1", center: "3.9", outer: "4.2" })).toBeNull();
    expect(parseGrooves({ inner: "13", center: "3.9", outer: "4.2" })).toBeNull();
    expect(parseGrooves({ inner: "가", center: "3.9", outer: "4.2" })).toBeNull();
  });
});
