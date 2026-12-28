import { describe, expect, it } from "vitest";
import { fitEllipse, measureDepth, type Point } from "../lib/measure/coinDepth";
import { PRACTICE_DEPTH_MM, PRACTICE_GEOMETRY as G } from "../lib/measure/practicePhoto";

/** 깊이 d인 동전을 yaw만큼 비스듬히, roll만큼 기울여 찍은 사진 좌표를 만든다. */
function photo(depth: number, yaw = 0, roll = 0, count = 6) {
  const h = 12 - depth;
  const limit = Math.acos(h / 12);
  const project = (x: number, y: number): Point => {
    const px = x * Math.cos(yaw) * 40;
    const py = y * 40;
    return {
      x: 1500 + px * Math.cos(roll) - py * Math.sin(roll),
      y: 2000 + px * Math.sin(roll) + py * Math.cos(roll),
    };
  };
  const from = Math.PI / 2 + limit;
  const span = 2 * Math.PI - 2 * limit;
  const rim = Array.from({ length: count }, (_, i) => {
    const t = from + (span * i) / (count - 1);
    return project(12 * Math.cos(t), 12 * Math.sin(t));
  });
  return { rim, surface: [project(-10, h), project(10, h)] as [Point, Point] };
}

describe("measureDepth", () => {
  it.each([0.5, 1.6, 3, 4, 7.5])("정면 사진에서 %f mm를 되찾는다", (d) => {
    const { rim, surface } = photo(d);
    const r = measureDepth(rim, surface);
    expect(r.ok && r.depthMm).toBeCloseTo(d, 6);
  });

  it("비스듬히 찍고 휴대폰을 기울여도 값이 같다", () => {
    const { rim, surface } = photo(3, 0.5, 0.3, 8);
    const r = measureDepth(rim, surface);
    expect(r.ok && r.depthMm).toBeCloseTo(3, 6);
  });

  it("표면 선의 어느 두 곳을 눌러도, 순서를 바꿔도 값이 같다", () => {
    const { rim, surface: [a, b] } = photo(4, 0.3);
    const mid = { x: a.x * 0.8 + b.x * 0.2, y: a.y * 0.8 + b.y * 0.2 };
    const r = measureDepth(rim, [b, mid]);
    expect(r.ok && r.depthMm).toBeCloseTo(4, 6);
  });

  it("연습 그림의 깊이가 표시한 값과 같다", () => {
    const rim = [-3.6, -2.9, -2.2, -1.4, -0.6, 0.3].map((t) => ({
      x: G.center.x + G.rx * Math.cos(t),
      y: G.center.y + G.ry * Math.sin(t),
    }));
    const r = measureDepth(rim, [{ x: 200, y: G.surfaceY }, { x: 1000, y: G.surfaceY }]);
    expect(r.ok && r.depthMm).toBeCloseTo(PRACTICE_DEPTH_MM, 6);
  });

  it("잴 수 없는 입력은 이유를 돌려준다", () => {
    const { rim, surface } = photo(3);
    const error = (p: Point[], s: [Point, Point]) => {
      const r = measureDepth(p, s);
      return r.ok ? null : r.error;
    };
    expect(error(rim.slice(0, 5), surface)).toBe("too-few-points");
    expect(error(rim, [surface[0], surface[0]])).toBe("line-too-short");
    expect(error(rim, [{ x: 0, y: 4000 }, { x: 3000, y: 4000 }])).toBe("line-misses-coin");
    const steep = photo(3, 1.1);
    expect(error(steep.rim, steep.surface)).toBe("too-oblique");
    const line = Array.from({ length: 6 }, (_, i) => ({ x: i * 100, y: i * 100 }));
    expect(error(line, surface)).toBe("not-ellipse");
  });
});

describe("fitEllipse", () => {
  it("축 길이와 방향을 찾는다", () => {
    const pts = Array.from({ length: 8 }, (_, i) => {
      const t = (i * Math.PI) / 4;
      const x = 300 * Math.cos(t);
      const y = 240 * Math.sin(t);
      return { x: 50 + x * Math.cos(0.4) - y * Math.sin(0.4), y: 80 + x * Math.sin(0.4) + y * Math.cos(0.4) };
    });
    const e = fitEllipse(pts)!;
    expect(e.semiMajor).toBeCloseTo(300, 5);
    expect(e.semiMinor).toBeCloseTo(240, 5);
    expect(e.center.x).toBeCloseTo(50, 5);
    expect(Math.abs(Math.tan(e.angle))).toBeCloseTo(Math.tan(0.4), 5);
  });
});
