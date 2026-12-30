import { addDays, daysUntil } from "./dates";
import type { Wheel, WheelState } from "./history";

/** 이만큼까지의 차이는 측정 오차일 수 있어 닳는 속도로 쓰지 않는다. */
const ERROR_MM = 0.5;
const REPLACE_MM = 3;
const MAX_DAYS = 365;

/**
 * 두 번 잰 값으로 3mm가 되는 날을 어림한다. 가장 먼저 닿는 바퀴를 돌려준다.
 * 차이가 오차 안이거나 이미 3mm 이하인 바퀴는 뺀다.
 */
export function wearForecast(states: WheelState[]): { wheel: Wheel; date: string } | null {
  const found = states.flatMap(({ wheel, current, previous }) => {
    if (!current || !previous || current.mm <= REPLACE_MM) return [];
    const worn = Math.round((previous.mm - current.mm) * 10) / 10;
    if (worn <= ERROR_MM) return [];
    const days = Math.round(((current.mm - REPLACE_MM) / worn) * daysUntil(previous.date, current.date));
    return days <= MAX_DAYS ? [{ wheel, date: addDays(current.date, days) }] : [];
  });
  return found.sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}
