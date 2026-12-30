import { addDays, parseDate } from "./dates";

export const WHEELS = ["앞 왼쪽", "앞 오른쪽", "뒤 왼쪽", "뒤 오른쪽"] as const;
export type Wheel = (typeof WHEELS)[number];
export type Reading = { wheel: Wheel; mm: number; date: string };
export type WheelState = { wheel: Wheel; current: Reading | null; previous: Reading | null };

/** 같은 날 같은 바퀴를 다시 재면 새 값으로 바꾼다. */
export function addReading(history: Reading[], reading: Reading): Reading[] {
  return [...history.filter((r) => r.wheel !== reading.wheel || r.date !== reading.date), reading];
}

/** 가장 최근에 잰 날과 그 전날의 값을 이번 점검으로 본다. 밤 12시를 넘겨 재도 이어진다. */
export function wheelStates(history: Reading[]): WheelState[] {
  const latest = history.reduce((max, r) => (r.date > max ? r.date : max), "");
  const since = latest && addDays(latest, -1);
  return WHEELS.map((wheel) => {
    const readings = history.filter((r) => r.wheel === wheel).sort((a, b) => b.date.localeCompare(a.date));
    const current = readings[0] && readings[0].date >= since ? readings[0] : null;
    const previous = current ? (readings.find((r) => r.date < since) ?? null) : (readings[0] ?? null);
    return { wheel, current, previous };
  });
}

export function shallowest(states: WheelState[]): Reading | null {
  return states.reduce<Reading | null>((min, s) => (s.current && (!min || s.current.mm < min.mm) ? s.current : min), null);
}

/** 지난번과의 차이를 말로 바꾼다. 0.5mm까지는 측정 오차일 수 있다고 알린다. */
export function changeText(current: number, previous: number): string {
  const diff = Math.round((previous - current) * 10) / 10;
  if (diff === 0) return "지난번과 같습니다.";
  if (diff < -0.5) return `지난번보다 ${(-diff).toFixed(1)}mm 깊게 나왔습니다. 타이어를 바꾸지 않았다면 다시 재 보세요.`;
  const change = diff > 0 ? `지난번보다 ${diff.toFixed(1)}mm 줄었습니다.` : `지난번보다 ${(-diff).toFixed(1)}mm 깊게 나왔습니다.`;
  return Math.abs(diff) <= 0.5 ? `${change} 측정 오차일 수 있습니다.` : change;
}

export function parseHistory(json: string | null): Reading[] {
  try {
    const data: unknown = JSON.parse(json ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter(
      (r): r is Reading =>
        WHEELS.includes(r?.wheel) && Number.isFinite(r.mm) && typeof r.date === "string" && parseDate(r.date) !== null,
    );
  } catch {
    return [];
  }
}
