import { daysUntil, korean } from "./dates";
import { WHEELS, wheelStates, type Log, type Reading, type Wheel } from "./history";
import { eventsOf } from "./log";
import { ERROR_MM, wearDate } from "./wear";

/** 타이어마다 끊어 놓은 측정값. 교체한 날에서 선이 끊긴다. */
export function tireLines(log: Log, wheel: Wheel): Reading[][] {
  const lines: Reading[][] = [[]];
  for (const e of eventsOf(log, wheel)) {
    if (e.mm === null) lines.push([]);
    else lines.at(-1)!.push({ wheel, mm: e.mm, date: e.date });
  }
  return lines;
}

/** 지금 달린 타이어의 변화를 한두 문장으로. 오차 안의 변화는 닳았다고 하지 않는다. */
export function trendText(log: Log, wheel: Wheel): string {
  const lines = tireLines(log, wheel);
  const line = lines.at(-1)!;
  if (line.length === 0) return lines.length > 1 ? "새 타이어를 아직 재지 않았습니다. 지금 재 두면 여기서부터 이어집니다." : "아직 재지 않은 바퀴입니다.";
  const first = line[0];
  const last = line.at(-1)!;
  if (line.length === 1) return `${korean(first.date)}에 한 번 쟀습니다. 다음에 재면 선이 이어집니다.`;
  const worn = Math.round((first.mm - last.mm) * 10) / 10;
  const span = `${korean(first.date)}부터 ${daysUntil(first.date, last.date)}일 동안`;
  if (worn < -ERROR_MM) return `${span} ${(-worn).toFixed(1)}mm 깊어졌습니다. 타이어를 바꿨다면 아래에서 표시하고, 아니면 다시 재 보세요.`;
  if (worn <= ERROR_MM) return `${span} ${Math.abs(worn).toFixed(1)}mm 차이입니다. 측정 오차 안이라 닳았다고 보기 어렵습니다.`;
  const date = wearDate(first, last);
  return `${span} ${worn.toFixed(1)}mm 줄었습니다.${date ? ` 이 속도면 ${korean(date)}쯤 3mm가 됩니다.` : ""}`;
}

/** 두 값이 저마다 0.5mm씩 어긋나도 설명되지 않는 차이 */
const GAP_MM = 1;

/** 같은 축의 왼쪽과 오른쪽이 뚜렷이 다르게 닳았으면 알린다. 한쪽만 바꾼 타이어끼리는 비교하지 않는다. */
export function sideGap(log: Log): { shallow: Wheel; deep: Wheel; mm: number } | null {
  const states = wheelStates(log);
  const since = (wheel: Wheel) => log.replaced.filter((x) => x.wheel === wheel).map((x) => x.date).sort().at(-1);
  const gaps = [0, 2].flatMap((i) => {
    const pair = [WHEELS[i], WHEELS[i + 1]].map((w) => states.find((s) => s.wheel === w)?.current);
    const [a, b] = pair;
    if (!a || !b || since(a.wheel) !== since(b.wheel)) return [];
    const mm = Math.round(Math.abs(a.mm - b.mm) * 10) / 10;
    return mm > GAP_MM ? [{ shallow: a.mm < b.mm ? a.wheel : b.wheel, deep: a.mm < b.mm ? b.wheel : a.wheel, mm }] : [];
  });
  return gaps.sort((a, b) => b.mm - a.mm)[0] ?? null;
}
