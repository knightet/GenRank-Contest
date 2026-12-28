import { describe, expect, it } from "vitest";
import { CARD_LONG_MM as L, CARD_SHORT_MM as S, CARD_THICKNESS_MM as T, findCard, focalPx, measureStep, type Point } from "../lib/measure/cardStep";
import { PRACTICE_DEPTH_MM, PRACTICE_SIZE, practicePoint } from "../lib/measure/practicePhoto";

const PHOTO = { width: 3000, height: 4000 };
const FOCAL = focalPx(PHOTO);
const INSET = 3.18 * (1 - Math.SQRT1_2);

type Camera = { pitch?: number; yaw?: number; roll?: number; away?: number };

/** away(mm) 떨어져 카드를 찍은 사진 좌표. zMm은 앞 카드보다 뒤로 간 거리. */
function camera({ pitch = 0, yaw = 0, roll = 0, away = 200 }: Camera, w: number, h: number) {
  return (xMm: number, yMm: number, zMm = 0): Point => {
    let [x, y, z] = [xMm - w / 2, yMm - h / 2, zMm];
    [x, y] = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)];
    [y, z] = [y * Math.cos(pitch) - z * Math.sin(pitch), y * Math.sin(pitch) + z * Math.cos(pitch)];
    [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
    return { x: 1500 + (FOCAL * x) / (away + z), y: 2000 + (FOCAL * y) / (away + z) };
  };
}

function shoot(depth: number, view: Camera = {}, [w, h] = [S, L]) {
  const at = camera(view, w, h);
  const corners = [at(INSET, INSET), at(w - INSET, INSET), at(w - INSET, h - INSET), at(INSET, h - INSET)];
  return { at, corners, ends: [at(w / 2, h), at(w / 2, h + depth, T)] as [Point, Point] };
}

function measure(corners: Point[], ends: [Point, Point], photo = PHOTO) {
  const card = findCard(corners, photo);
  return card.ok ? measureStep(card.card, ends) : card;
}
const depthOf = (corners: Point[], ends: [Point, Point], photo = PHOTO) => {
  const r = measure(corners, ends, photo);
  return r.ok ? r.depthMm : r.error;
};

describe("두 카드가 어긋난 길이", () => {
  it.each([0.5, 1.6, 3, 4, 8])("정면 사진에서 %f mm를 되찾는다", (d) => {
    const { corners, ends } = shoot(d);
    expect(depthOf(corners, ends)).toBeCloseTo(d, 6);
  });

  it("비스듬히 찍고 휴대폰을 돌려도 값이 같다", () => {
    for (const view of [{ pitch: 0.2 }, { yaw: 0.2 }, { pitch: 0.1, yaw: -0.15, roll: 0.7 }, { roll: 2.5 }]) {
      const { corners, ends } = shoot(3, view);
      expect(depthOf(corners, ends)).toBeCloseTo(3, 6);
    }
  });

  it("누르는 순서와 카드 방향이 달라도 값이 같다", () => {
    const { corners: [a, b, c, d], ends: [front, back] } = shoot(3, { pitch: 0.1 });
    expect(depthOf([c, a, d, b], [back, front])).toBeCloseTo(3, 6);
    const wide = shoot(3, { yaw: 0.1 }, [L, S]);
    expect(depthOf(wide.corners, wide.ends)).toBeCloseTo(3, 6);
  });

  it("반대쪽에서 찍어 뒤 카드가 위로 나와도 잰다", () => {
    const { at, corners } = shoot(3);
    expect(depthOf(corners, [at(S / 2, 0), at(S / 2, -3, T)])).toBeCloseTo(3, 6);
  });

  it("가까이서 찍거나 카메라 화각이 달라도 카드 두께 때문에 생기는 오차가 0.2mm 이하다", () => {
    let accepted = 0;
    for (const away of [110, 150, 250, 400])
      for (const lens of [0.9, 1, 1.15])
        for (let deg = -24; deg <= 24; deg += 4) {
          // 화각이 다른 카메라: 같은 장면이 사진 가운데를 기준으로 lens배 크게 찍힌다.
          const zoom = (p: Point) => ({ x: 1500 + (p.x - 1500) * lens, y: 2000 + (p.y - 2000) * lens });
          const { corners, ends } = shoot(3, { pitch: (deg * Math.PI) / 180, away });
          const r = measure(corners.map(zoom), [zoom(ends[0]), zoom(ends[1])]);
          if (!r.ok) continue;
          accepted++;
          expect(Math.abs(r.depthMm - 3)).toBeLessThan(0.2);
        }
    expect(accepted).toBeGreaterThan(120);
  });

  it("모서리를 0.5mm씩 잘못 눌러도 0.2mm 안쪽이다", () => {
    const { at, ends } = shoot(3);
    const i = INSET;
    const off = [at(i - 0.5, i + 0.5), at(S - i + 0.5, i - 0.5), at(S - i - 0.5, L - i + 0.5), at(i + 0.5, L - i - 0.5)];
    const r = measure(off, ends);
    expect(r.ok && Math.abs(r.depthMm - 3)).toBeLessThan(0.2);
  });

  it("연습 그림의 깊이가 표시한 값과 같다", () => {
    const corners = [[INSET, INSET], [S - INSET, INSET], [S - INSET, L - INSET], [INSET, L - INSET]].map(([x, y]) => practicePoint(x, y));
    expect(depthOf(corners, [practicePoint(S / 2, L), practicePoint(S / 2, L + PRACTICE_DEPTH_MM, true)], PRACTICE_SIZE)).toBeCloseTo(PRACTICE_DEPTH_MM, 6);
  });
});

describe("잴 수 없는 입력은 이유를 돌려준다", () => {
  const { at, corners, ends } = shoot(3);
  it("카드 모양이 아님", () => {
    expect(depthOf(corners.slice(0, 3), ends)).toBe("not-card");
    expect(depthOf([corners[0], corners[0], corners[1], corners[2]], ends)).toBe("not-card");
    expect(depthOf([at(0, 0), at(S, 0), at(S, S), at(0, S)], ends)).toBe("not-card");
    expect(depthOf([at(0, 0), at(S, 0), at(S / 2, 10), at(S / 2, L)], ends)).toBe("not-card");
  });
  it("너무 비스듬함", () => {
    const steep = shoot(3, { pitch: 0.6 });
    expect(depthOf(steep.corners, steep.ends)).toBe("too-oblique");
  });
  it("카드 끝이 아닌 곳을 누름", () => {
    expect(depthOf(corners, [at(S / 2, L / 2), at(S / 2, L)])).toBe("ends-off-edge");
    expect(depthOf(corners, [at(S / 2, L), at(S / 2, L + 30, T)])).toBe("ends-off-edge");
    expect(depthOf(corners, [at(8, L), at(40, L + 3, T)])).toBe("ends-apart");
  });
});
