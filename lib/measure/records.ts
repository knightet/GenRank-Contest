export type TestRecord = {
  id: string;
  label: string;
  photoMm: number;
  actualMm: number;
};

/** 시험 기준: 10곳 이상 재고, 그중 80%가 0.5mm 안쪽이면 통과. */
export const MIN_SPOTS = 10;
export const PASS_RATE = 0.8;
export const CLOSE_MM = 0.5;
/** 1mm 넘게 어긋난 곳이 4곳이면 숫자 측정을 멈추고 다시 정한다. */
export const FAR_MM = 1;
export const STOP_COUNT = 4;

/** 사진 값에서 실제 깊이를 뺀 차이. 소수 계산 찌꺼기를 없애려고 0.01mm로 반올림한다. */
export function difference(r: Pick<TestRecord, "photoMm" | "actualMm">): number {
  return Math.round((r.photoMm - r.actualMm) * 100) / 100;
}

export type Summary = {
  total: number;
  close: number;
  far: number;
  /** 평균 차이. 한쪽으로 치우치면 촬영 방법에 문제가 있다는 신호다. */
  bias: number;
  verdict: "collecting" | "pass" | "fail" | "stop";
};

export function summarize(records: TestRecord[]): Summary {
  const diffs = records.map(difference);
  const total = diffs.length;
  const close = diffs.filter((d) => Math.abs(d) <= CLOSE_MM).length;
  const far = diffs.filter((d) => Math.abs(d) > FAR_MM).length;
  const bias = total ? diffs.reduce((s, d) => s + d, 0) / total : 0;
  let verdict: Summary["verdict"] = "collecting";
  if (far >= STOP_COUNT) verdict = "stop";
  else if (total >= MIN_SPOTS) verdict = close / total >= PASS_RATE ? "pass" : "fail";
  return { total, close, far, bias, verdict };
}

export function signed(mm: number): string {
  return `${mm > 0 ? "+" : ""}${mm.toFixed(1)}`;
}

/** README에 그대로 붙일 수 있는 표 */
export function toMarkdown(records: TestRecord[]): string {
  const rows = records.map((r, i) => {
    const label = r.label.replace(/\|/g, "/");
    return `| ${i + 1} | ${label} | ${r.photoMm.toFixed(1)} | ${r.actualMm.toFixed(1)} | ${signed(difference(r))} |`;
  });
  return ["| 번호 | 잰 곳 | 카드 사진(mm) | 실제(mm) | 차이(mm) |", "| --- | --- | --- | --- | --- |", ...rows].join("\n");
}

/** 저장된 값이 깨져 있어도 화면이 멈추지 않게 맞는 줄만 살린다. */
export function parseRecords(json: string | null): TestRecord[] {
  if (!json) return [];
  try {
    const data: unknown = JSON.parse(json);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (r): r is TestRecord =>
        typeof r?.id === "string" &&
        typeof r.label === "string" &&
        Number.isFinite(r.photoMm) &&
        Number.isFinite(r.actualMm),
    );
  } catch {
    return [];
  }
}
