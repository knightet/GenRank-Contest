import { parseDate } from "./dates";
import { addReading, isReading, tireNumber, WHEELS, type Log, type Reading, type Replacement, type Wheel } from "./history";

/** 한 바퀴에서 일어난 일을 순서대로. mm가 null이면 타이어 교체. */
export type Event = { wheel: Wheel; date: string; mm: number | null };

const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);
const changesOf = (log: Log, wheel: Wheel) => log.replaced.filter((x) => x.wheel === wheel).sort(byDate);

/** 이만큼보다 깊어졌으면 측정 오차가 아니라 새 타이어로 본다. */
const NEW_TIRE_MM = 0.5;

/**
 * 타이어를 바꾼 날을 적는다. 그 뒤에 잰 값은 새 타이어의 값으로 옮긴다.
 * 바꾼 날에 잰 값은 바로 앞보다 뚜렷이 깊을 때만 새 타이어로 본다.
 */
export function markReplaced({ readings, replaced }: Log, wheel: Wheel, date: string): Log {
  const now = tireNumber(replaced, wheel);
  const before = readings.filter((r) => r.wheel === wheel && (r.tire ?? 0) === now && r.date < date).sort(byDate).at(-1);
  const isNew = (r: Reading) => r.date > date || (r.date === date && before !== undefined && r.mm > before.mm + NEW_TIRE_MM);
  return {
    readings: readings.map((r) => (r.wheel === wheel && (r.tire ?? 0) === now && isNew(r) ? { ...r, tire: now + 1 } : r)),
    replaced: [...replaced, { wheel, date }],
  };
}

/** 마지막 교체 표시를 지우고 그 뒤의 값을 앞 타이어에 잇는다. */
export function undoReplaced(log: Log, wheel: Wheel): Log {
  const last = changesOf(log, wheel).at(-1);
  if (!last) return log;
  const n = tireNumber(log.replaced, wheel);
  return {
    readings: log.readings.reduce<Reading[]>((list, r) => addReading(list, r.wheel === wheel && (r.tire ?? 0) >= n ? { ...r, tire: n - 1 } : r), []),
    replaced: log.replaced.filter((x) => x !== last),
  };
}

export function eventsOf(log: Log, wheel: Wheel): Event[] {
  const changes = changesOf(log, wheel);
  return Array.from({ length: changes.length + 1 }, (_, n) => [
    ...log.readings.filter((r) => r.wheel === wheel && Math.min(r.tire ?? 0, changes.length) === n).sort(byDate),
    ...(changes[n] ? [{ ...changes[n], mm: null }] : []),
  ]).flat().map(({ wheel: w, date, mm }) => ({ wheel: w, date, mm }));
}

/** 두 기록을 합친다. 같은 날 같은 타이어를 잰 값이 다르면 지금 기록을 남긴다. */
export function mergeLogs(now: Log, file: Log): Log {
  const replaced = [...now.replaced, ...file.replaced].filter((x, i, all) => all.findIndex((y) => y.wheel === x.wheel && y.date === x.date) === i);
  const move = (log: Log) =>
    log.readings.map((r): Reading => {
      const since = changesOf(log, r.wheel)[(r.tire ?? 0) - 1]?.date ?? "";
      return { ...r, tire: replaced.filter((x) => x.wheel === r.wheel && (x.date <= since || x.date < r.date)).length };
    });
  return { readings: [...move(file), ...move(now)].reduce<Reading[]>(addReading, []), replaced };
}

const HEAD = "날짜,바퀴,홈 깊이(mm)";
const CHANGED = "타이어 교체";

/** 표 프로그램에서도 열리는 보관 파일 */
export const toCsv = (log: Log) =>
  `\uFEFF${[HEAD, ...WHEELS.flatMap((w) => eventsOf(log, w)).sort(byDate).map((e) => `${e.date},${e.wheel},${e.mm === null ? CHANGED : e.mm.toFixed(1)}`)].join("\r\n")}\r\n`;

/** 읽을 수 있는 줄이 하나도 없으면 null. skipped는 읽지 못한 줄 수. */
export function fromCsv(text: string): { log: Log; skipped: number } | null {
  const rows = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim() && line.trim() !== HEAD);
  const log: Log = { readings: [], replaced: [] };
  let skipped = 0;
  for (const row of rows) {
    const [date = "", wheel, value = ""] = row.split(",").map((c) => c.trim());
    const known = WHEELS.find((w) => w === wheel);
    const reading = { wheel: known, date, mm: value === "" ? NaN : Number(value), tire: known && tireNumber(log.replaced, known) };
    if (known && parseDate(date) && value === CHANGED) log.replaced.push({ wheel: known, date } satisfies Replacement);
    else if (isReading(reading)) log.readings = addReading(log.readings, reading);
    else skipped++;
  }
  return log.readings.length + log.replaced.length > 0 ? { log, skipped } : null;
}
