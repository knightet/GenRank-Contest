/** 100원 동전 지름(mm). 이 값을 자로 삼아 홈 깊이를 잰다. */
export const COIN_DIAMETER_MM = 24;
/** 타원은 미지수가 5개다. 손가락 오차를 줄이려고 하나 더 받는다. */
export const MIN_RIM_POINTS = 6;

export type Point = { x: number; y: number };

/** 타원을 단위원으로 바꾸는 변환: u = L^T (p - center) */
export type Ellipse = {
  center: Point;
  l11: number;
  l21: number;
  l22: number;
  semiMajor: number;
  semiMinor: number;
  /** 긴 축의 방향(라디안) */
  angle: number;
};

export type MeasureError =
  | "too-few-points"
  | "not-ellipse"
  | "line-too-short"
  | "line-misses-coin"
  | "too-oblique";

export type MeasureResult =
  | { ok: true; depthMm: number; ellipse: Ellipse }
  | { ok: false; error: MeasureError };

/** 부분 피벗 가우스 소거. 풀 수 없으면 null. */
function solve(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    }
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

/**
 * 테두리 점에 타원을 맞춘다.
 * x² + y² = A(x² − y²) + Bxy + Cx + Dy + E 꼴의 최소제곱이라 A = B = 0이면 원이 된다.
 */
export function fitEllipse(points: Point[]): Ellipse | null {
  if (points.length < 5) return null;
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  const scale = Math.sqrt(points.reduce((s, p) => s + (p.x - mx) ** 2 + (p.y - my) ** 2, 0) / n);
  if (!(scale > 0)) return null;

  const ata = Array.from({ length: 5 }, () => new Array<number>(5).fill(0));
  const atb = new Array<number>(5).fill(0);
  for (const p of points) {
    const x = (p.x - mx) / scale;
    const y = (p.y - my) / scale;
    const row = [x * x - y * y, x * y, x, y, 1];
    const b = x * x + y * y;
    for (let i = 0; i < 5; i++) {
      atb[i] += row[i] * b;
      for (let j = 0; j < 5; j++) ata[i][j] += row[i] * row[j];
    }
  }
  const s = solve(ata, atb);
  if (!s) return null;
  const [A, B, C, D, E] = s;

  // a x² + 2b xy + c y² − Cx − Dy − E = 0
  const a = 1 - A;
  const b = -B / 2;
  const c = 1 + A;
  const det = a * c - b * b;
  if (!(det > 1e-9) || a <= 0) return null;
  const cx = (C * c - D * b) / (2 * det);
  const cy = (D * a - C * b) / (2 * det);
  const k = E + a * cx * cx + 2 * b * cx * cy + c * cy * cy;
  if (!(k > 0)) return null;

  const m11 = a / k / scale ** 2;
  const m12 = b / k / scale ** 2;
  const m22 = c / k / scale ** 2;
  const mean = (m11 + m22) / 2;
  const diff = Math.hypot((m11 - m22) / 2, m12);
  const l11 = Math.sqrt(m11);
  const l21 = m12 / l11;
  return {
    center: { x: cx * scale + mx, y: cy * scale + my },
    l11,
    l21,
    l22: Math.sqrt(m22 - l21 * l21),
    semiMajor: 1 / Math.sqrt(mean - diff),
    semiMinor: 1 / Math.sqrt(mean + diff),
    angle: Math.atan2(2 * m12, m11 - m22) / 2 + Math.PI / 2,
  };
}

/**
 * 깊이 = 24 × (1 − 보이는 높이 ÷ 동전 지름).
 * 사진 속 타원을 원으로 되돌린 뒤 중심에서 표면 선까지의 거리로 구하므로,
 * 비스듬히 찍거나 휴대폰을 기울여도 식이 그대로 맞는다.
 * 홈은 12mm보다 얕으므로 동전 중심은 늘 표면 위에 있다고 본다.
 */
export function measureDepth(rim: Point[], surface: readonly [Point, Point]): MeasureResult {
  if (rim.length < MIN_RIM_POINTS) return { ok: false, error: "too-few-points" };
  const ellipse = fitEllipse(rim);
  if (!ellipse) return { ok: false, error: "not-ellipse" };
  if (ellipse.semiMinor / ellipse.semiMajor < 0.7) return { ok: false, error: "too-oblique" };

  const toUnit = (p: Point) => {
    const dx = p.x - ellipse.center.x;
    const dy = p.y - ellipse.center.y;
    return { x: ellipse.l11 * dx + ellipse.l21 * dy, y: ellipse.l22 * dy };
  };
  const p = toUnit(surface[0]);
  const q = toUnit(surface[1]);
  const length = Math.hypot(q.x - p.x, q.y - p.y);
  if (length < 0.5) return { ok: false, error: "line-too-short" };
  const h = Math.abs(p.x * q.y - q.x * p.y) / length;
  if (h >= 1) return { ok: false, error: "line-misses-coin" };
  return { ok: true, depthMm: (COIN_DIAMETER_MM / 2) * (1 - h), ellipse };
}
