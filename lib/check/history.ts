import { addDays, parseDate } from "./dates";

export const WHEELS = ["앞 왼쪽", "앞 오른쪽", "뒤 왼쪽", "뒤 오른쪽"] as const;
export type Wheel = (typeof WHEELS)[number];
/** tire: 그 바퀴에 몇 번째로 단 타이어인가. 교체한 적이 없으면 0이고, 예전 기록에는 없다. */
export type Reading = { wheel: Wheel; mm: number; date: string; tire?: number };
export type Replacement = { wheel: Wheel; date: string };
export type Log = { readings: Reading[]; replaced: Replacement[] };
/** first: 지금 타이어를 처음 잰 값 (이번 점검 전의 값만) */
export type WheelState = { wheel: Wheel; current: Reading | null; previous: Reading | null; first: Reading | null };

export const tireNumber = (replaced: Replacement[], wheel: Wheel) => replaced.filter((x) => x.wheel === wheel).length;

/** 같은 날 같은 타이어를 다시 재면 새 값으로 바꾼다. */
export function addReading(history: Reading[], reading: Reading): Reading[] {
  return [...history.filter((r) => r.wheel !== reading.wheel || r.date !== reading.date || (r.tire ?? 0) !== (reading.tire ?? 0)), reading];
}

/** 가장 최근에 잰 날과 그 전날의 값을 이번 점검으로 본다. 밤 12시를 넘겨 재도 이어진다. 교체하기 전 타이어의 값은 뺀다. */
export function wheelStates({ readings: all, replaced }: Log): WheelState[] {
  const history = all.filter((r) => (r.tire ?? 0) >= tireNumber(replaced, r.wheel));
  const latest = history.reduce((max, r) => (r.date > max ? r.date : max), "");
  const since = latest && addDays(latest, -1);
  return WHEELS.map((wheel) => {
    const readings = history.filter((r) => r.wheel === wheel).sort((a, b) => b.date.localeCompare(a.date));
    const current = readings[0] && readings[0].date >= since ? readings[0] : null;
    const previous = current ? (readings.find((r) => r.date < since) ?? null) : (readings[0] ?? null);
    const first = current ? (readings.findLast((r) => r.date < since) ?? null) : null;
    return { wheel, current, previous, first };
  });
}

export function shallowest(states: WheelState[]): Reading | null {
  return states.reduce<Reading | null>((min, s) => (s.current && (!min || s.current.mm < min.mm) ? s.current : min), null);
}

/** 지난번과의 차이를 말로 바꾼다. 0.5mm까지는 측정 오차일 수 있다고 알린다. */
export function changeText(current: number, previous: number): string {
  const diff = Math.round((previous - current) * 10) / 10;
  if (diff === 0) return "지난번과 같습니다.";
  if (diff < -0.5) return `지난번보다 ${(-diff).toFixed(1)}mm 깊게 나왔습니다. 타이어를 바꿨다면 추이에서 교체로 표시하고, 아니면 다시 재 보세요.`;
  const change = diff > 0 ? `지난번보다 ${diff.toFixed(1)}mm 줄었습니다.` : `지난번보다 ${(-diff).toFixed(1)}mm 깊게 나왔습니다.`;
  return Math.abs(diff) <= 0.5 ? `${change} 측정 오차일 수 있습니다.` : change;
}

const isReplacement = (x: Partial<Replacement> | null): x is Replacement => WHEELS.includes(x?.wheel as Wheel) && typeof x?.date === "string" && parseDate(x.date) !== null;
export const isReading = (r: Partial<Reading> | null): r is Reading =>
  isReplacement(r) && Number.isFinite((r as Reading).mm) && (r as Reading).mm >= 0 && ((r as Reading).tire === undefined || Number.isInteger((r as Reading).tire));

function parseList<T>(json: string | null, valid: (x: Partial<T> | null) => x is T & Partial<T>): T[] {
  try {
    const data: unknown = JSON.parse(json ?? "[]");
    return Array.isArray(data) ? data.filter(valid) : [];
  } catch {
    return [];
  }
}

/** 저장해 둔 측정값과 교체한 날. 깨진 줄은 버린다. */
export const parseLog = (readings: string | null, replaced: string | null): Log => ({ readings: parseList(readings, isReading), replaced: parseList(replaced, isReplacement) });
