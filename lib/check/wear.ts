import { addDays, daysUntil } from "./dates";
import type { Reading, Wheel, WheelState } from "./history";

/** 이만큼까지의 차이는 측정 오차일 수 있어 닳는 속도로 쓰지 않는다. */
export const ERROR_MM = 0.5;
const REPLACE_MM = 3;
const MAX_DAYS = 365;

/** 두 값으로 3mm가 되는 날을 어림한다. 차이가 오차 안이거나 이미 3mm 이하거나 1년보다 멀면 null. */
export function wearDate(first: Reading, last: Reading): string | null {
  const worn = Math.round((first.mm - last.mm) * 10) / 10;
  if (last.mm <= REPLACE_MM || worn <= ERROR_MM) return null;
  const days = Math.round(((last.mm - REPLACE_MM) / worn) * daysUntil(first.date, last.date));
  return days <= MAX_DAYS ? addDays(last.date, days) : null;
}

/** 지금 타이어를 처음 잰 값과 이번 값으로 어림한다. 사이가 길수록 측정 오차가 덜 섞인다. 가장 먼저 닿는 바퀴를 돌려준다. */
export function wearForecast(states: WheelState[]): { wheel: Wheel; date: string; days: number } | null {
  const found = states.flatMap(({ wheel, current, first }) => {
    const date = current && first && wearDate(first, current);
    return date ? [{ wheel, date, days: daysUntil(first.date, current.date) }] : [];
  });
  return found.sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}
