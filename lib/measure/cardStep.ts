/** 신용카드, 면허증, 교통카드의 규격(ISO/IEC 7810 ID-1). 이 크기를 자로 삼는다. */
export const CARD_LONG_MM = 85.6;
export const CARD_SHORT_MM = 53.98;
export const CARD_THICKNESS_MM = 0.76;
const CORNER_RADIUS_MM = 3.18;
/** 둥근 모서리에서 가장 튀어나온 점은 두 변에서 이만큼 안쪽에 있다. */
const CORNER_INSET_MM = CORNER_RADIUS_MM * (1 - Math.SQRT1_2);

export type Point = { x: number; y: number };
export type Size = { width: number; height: number };

/** 휴대폰 기본 카메라(35mm 환산 약 24~26mm)의 초점거리. 사진 대각선 길이에 대한 비율이다. */
const FOCAL_RATIO = 0.57;
const MAX_TILT_DEG = 25;
export const focalPx = ({ width, height }: Size) => FOCAL_RATIO * Math.hypot(width, height);

export type Card = {
  widthMm: number;
  heightMm: number;
  /** 사진 좌표를 앞 카드 위의 mm 좌표로 바꾼다. */
  toCard: (p: Point) => Point;
  /** 앞 카드를 기준으로 한 카메라 위치(mm) */
  camera: Point & { distance: number };
  /** 네 변을 곧게 이은 사각형의 꼭짓점(사진 좌표). 누른 점이 맞는지 눈으로 확인하는 데 쓴다. */
  outline: Point[];
};

export type MeasureError = "not-card" | "too-oblique" | "ends-off-edge" | "ends-apart";
export type CardResult = { ok: true; card: Card } | { ok: false; error: MeasureError };
export type MeasureResult = { ok: true; depthMm: number } | { ok: false; error: MeasureError };

/** 부분 피벗 가우스 소거. 풀 수 없으면 null. */
function solve(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    if (Math.abs(a[pivot][col]) < 1e-10) return null;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = a[r][col] / a[col][col];
      for (let c = col; c <= n; c++) a[r][c] -= f * a[col][c];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}

type Homography = number[];

/** 네 점의 짝으로 원근 변환을 구한다. */
function homography(from: Point[], to: Point[]): Homography | null {
  const rows: number[][] = [];
  const rhs: number[] = [];
  from.forEach(({ x, y }, i) => {
    const { x: u, y: v } = to[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]);
    rhs.push(u, v);
  });
  const h = solve(rows, rhs);
  return h && [...h, 1];
}

function apply(h: Homography, { x, y }: Point): Point {
  const w = h[6] * x + h[7] * y + h[8];
  return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w };
}

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** 앞에 보이는 카드의 모서리 4곳(누른 순서 상관없음)으로 축척과 카메라 위치를 구한다. */
export function findCard(corners: Point[], photo: Size): CardResult {
  if (corners.length !== 4) return { ok: false, error: "not-card" };
  // 사진 가운데를 원점으로 하고 초점거리로 나누면 카메라에서 본 방향이 된다.
  const f = focalPx(photo);
  const toRay = (p: Point) => ({ x: (p.x - photo.width / 2) / f, y: (p.y - photo.height / 2) / f });
  const cx = corners.reduce((s, p) => s + p.x, 0) / 4;
  const cy = corners.reduce((s, p) => s + p.y, 0) / 4;
  const sorted = [...corners].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const side = sorted.map((p, i) => distance(p, sorted[(i + 1) % 4]));
  const convex = sorted.every((p, i) => {
    const [a, b] = [sorted[(i + 1) % 4], sorted[(i + 2) % 4]];
    const turn = (a.x - p.x) * (b.y - a.y) - (a.y - p.y) * (b.x - a.x);
    return turn > 0.5 * side[i] * side[(i + 1) % 4];
  });
  if (!convex) return { ok: false, error: "not-card" };

  const wide = side[0] + side[2] > side[1] + side[3];
  const [widthMm, heightMm] = wide ? [CARD_LONG_MM, CARD_SHORT_MM] : [CARD_SHORT_MM, CARD_LONG_MM];
  const c = CORNER_INSET_MM;
  const marks = [{ x: c, y: c }, { x: widthMm - c, y: c }, { x: widthMm - c, y: heightMm - c }, { x: c, y: heightMm - c }];
  const rays = sorted.map(toRay);
  const toPhoto = homography(marks, rays);
  const toMm = homography(rays, marks);
  if (!toPhoto || !toMm) return { ok: false, error: "not-card" };

  // 변환의 앞 두 열은 카드 가로·세로 방향이다. 진짜 카드라면 길이가 같고 서로 직각이다.
  const [across, down, origin] = [0, 1, 2].map((i) => [toPhoto[i], toPhoto[i + 3], toPhoto[i + 6]]);
  const [a, d] = [Math.sqrt(dot(across, across)), Math.sqrt(dot(down, down))];
  if (Math.abs(a / d - 1) > 0.15 || Math.abs(dot(across, down)) > 0.15 * a * d) return { ok: false, error: "not-card" };
  const x = across.map((v) => v / a);
  const y = down.map((v) => v / d);
  const normal = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  if (Math.abs(normal[2]) < Math.cos((MAX_TILT_DEG * Math.PI) / 180)) return { ok: false, error: "too-oblique" };
  const scale = (a + d) / 2;
  const camera = { x: -dot(x, origin) / scale, y: -dot(y, origin) / scale, distance: Math.abs(dot(normal, origin)) / scale };

  const outline = [{ x: 0, y: 0 }, { x: widthMm, y: 0 }, { x: widthMm, y: heightMm }, { x: 0, y: heightMm }].map((p) => {
    const r = apply(toPhoto, p);
    return { x: r.x * f + photo.width / 2, y: r.y * f + photo.height / 2 };
  });
  return { ok: true, card: { widthMm, heightMm, camera, outline, toCard: (p) => apply(toMm, toRay(p)) } };
}

/**
 * 홈 깊이 = 두 카드의 끝이 어긋난 길이.
 * 두 카드는 크기가 같으므로 어느 카드가 앞에 보여도, 위아래 어느 쪽 끝을 재도 값이 같다.
 * 뒤 카드는 앞 카드보다 두께만큼 멀리 있어 실제보다 안쪽에 보인다. 카메라 위치로 그 차이를 되돌린다.
 * ends: 앞 카드의 끝과 뒤 카드의 끝(순서 상관없음).
 */
export function measureStep(card: Card, ends: readonly [Point, Point]): MeasureResult {
  const [a, b] = ends.map(card.toCard);
  const { widthMm: w, heightMm: h } = card;
  const behind = (p: Point): Point => ({
    x: p.x + ((p.x - card.camera.x) * CARD_THICKNESS_MM) / card.camera.distance,
    y: p.y + ((p.y - card.camera.y) * CARD_THICKNESS_MM) / card.camera.distance,
  });
  // 변마다 (바깥으로 나간 거리, 변을 따라간 위치, 변의 길이)
  const sides = [
    (p: Point) => [-p.y, p.x, w],
    (p: Point) => [p.x - w, p.y, h],
    (p: Point) => [p.y - h, p.x, w],
    (p: Point) => [-p.x, p.y, h],
  ].map((read) => {
    const [inner, outer] = read(a)[0] <= read(b)[0] ? [a, b] : [b, a];
    const [front, back] = [read(inner), read(behind(outer))];
    const inside = [front, back].every(([, along, length]) => along > 0 && along < length);
    return { front, back, inside };
  });
  const near = sides
    .filter((s) => s.inside && Math.abs(s.front[0]) <= 2.5 && s.back[0] <= 20)
    .sort((s, t) => Math.abs(s.front[0]) - Math.abs(t.front[0]))[0];
  if (!near) return { ok: false, error: "ends-off-edge" };
  if (Math.abs(near.front[1] - near.back[1]) > 10) return { ok: false, error: "ends-apart" };
  return { ok: true, depthMm: Math.max(0, near.back[0] - near.front[0]) };
}
