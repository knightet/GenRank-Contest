"use client";

import { useState, type PointerEvent } from "react";
import { daysUntil, korean } from "@/lib/check/dates";
import { WHEELS, type Log, type Reading, type Wheel } from "@/lib/check/history";
import { tireLines } from "@/lib/check/trend";
import { ERROR_MM, wearDate } from "@/lib/check/wear";

const W = 340;
const H = 210;
const LEFT = 34;
const RIGHT = 18;
const TOP = 12;
const BOTTOM = 26;
/** 예상 날짜가 이보다 멀면 점선을 그리지 않는다. 잰 기간과 견준 값. */
const AHEAD = 0.6;

const points = (xy: number[][]) => xy.map((p) => p.map((n) => n.toFixed(1)).join()).join(" ");

/** 고른 바퀴는 굵은 선, 나머지는 가는 회색 선. 옅은 띠는 측정 오차다. */
export function TrendChart({ log, wheel }: { log: Log; wheel: Wheel }) {
  const [picked, setPicked] = useState<string | null>(null);
  const lines = Object.fromEntries(WHEELS.map((w) => [w, tireLines(log, w)])) as Record<Wheel, Reading[][]>;
  const dates = [...new Set(log.readings.map((r) => r.date))].sort();
  const start = [...dates, ...log.replaced.map((r) => r.date)].sort()[0];
  const lastDate = [...dates, ...log.replaced.map((r) => r.date)].sort().at(-1)!;

  const mine = lines[wheel].at(-1)!;
  const last = mine.at(-1);
  const goal = mine.length > 1 ? wearDate(mine[0], last!) : null;
  const measured = daysUntil(start, lastDate);
  const ahead = goal && last && daysUntil(lastDate, goal) <= measured * AHEAD ? goal : null;
  const end = ahead && ahead > lastDate ? ahead : lastDate;
  const span = daysUntil(start, end);
  const top = Math.max(8, Math.ceil(Math.max(...log.readings.map((r) => r.mm))));

  const x = (date: string) => (span === 0 ? (LEFT + W - RIGHT) / 2 : LEFT + 8 + (daysUntil(start, date) / span) * (W - LEFT - RIGHT - 8));
  const y = (mm: number) => TOP + (1 - Math.min(Math.max(mm, 0), top) / top) * (H - TOP - BOTTOM);
  const xy = (line: Reading[]) => line.map((r) => [x(r.date), y(r.mm)]);

  function pick(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * W;
    setPicked(dates.reduce((a, b) => (Math.abs(x(b) - at) < Math.abs(x(a) - at) ? b : a)));
  }

  const shown = picked && dates.includes(picked) ? picked : dates.at(-1)!;
  const changes = log.replaced.filter((r) => r.wheel === wheel);
  return (
    <figure className="trend-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${wheel} 바퀴 홈 깊이 추이. 값은 아래 날짜별 표에 있습니다.`} onPointerMove={pick} onPointerDown={pick}>
        {[0, top].map((mm) => <g key={mm}><path className="grid" d={`M${LEFT} ${y(mm)}H${W - RIGHT}`} /><text x={LEFT - 6} y={y(mm) + 4} textAnchor="end">{mm}</text></g>)}
        <path className="line-3" d={`M${LEFT} ${y(3)}H${W - RIGHT}`} /><text className="on" x={LEFT - 6} y={y(3) + 4} textAnchor="end">3</text>
        <path className="line-16" d={`M${LEFT} ${y(1.6)}H${W - RIGHT}`} /><text className="on" x={LEFT - 6} y={y(1.6) + 4} textAnchor="end">1.6</text>
        <path className="cross" d={`M${x(shown)} ${TOP}V${H - BOTTOM}`} />

        {WHEELS.filter((w) => w !== wheel).flatMap((w) => lines[w].map((line, i) => line.length > 1
          ? <polyline key={w + i} className="other" points={points(xy(line))} />
          : line.map((r) => <circle key={w + i} className="other-dot" cx={x(r.date)} cy={y(r.mm)} r="2.5" />)))}

        {changes.map((c, i) => (
          <g key={i}><path className="change" d={`M${x(c.date)} ${TOP}V${H - BOTTOM}`} /><text className="on" x={x(c.date) + (x(c.date) > W - 60 ? -5 : 5)} y={H - BOTTOM - 6} textAnchor={x(c.date) > W - 60 ? "end" : "start"}>교체</text></g>
        ))}
        {ahead && last && <path className="guess" d={`M${x(last.date)} ${y(last.mm)}L${x(ahead)} ${y(3)}`} />}
        {lines[wheel].map((line, i) => (
          <g key={i}>
            {line.length > 1 && <polygon className="error" points={points([...line.map((r) => [x(r.date), y(r.mm + ERROR_MM)]), ...line.map((r) => [x(r.date), y(r.mm - ERROR_MM)]).reverse()])} />}
            {line.length === 1 && <path className="error-one" d={`M${x(line[0].date)} ${y(line[0].mm + ERROR_MM)}V${y(line[0].mm - ERROR_MM)}`} />}
            <polyline className="mine" points={points(xy(line))} />
            {line.map((r) => <circle key={r.date} className="mine-dot" cx={x(r.date)} cy={y(r.mm)} r={r.date === shown ? 6 : 4.5} />)}
          </g>
        ))}
        {span > 0 && <text x={LEFT} y={H - 6}>{korean(start)}</text>}
        <text x={span > 0 ? W - RIGHT : x(end)} y={H - 6} textAnchor={span > 0 ? "end" : "middle"}>{korean(end)}{ahead === end && " 예상"}</text>
      </svg>
      <figcaption>
        <p className="readout" aria-live="off"><b>{korean(shown)}</b>{WHEELS.map((w) => {
          const found = lines[w].flat().filter((r) => r.date === shown).at(-1);
          return <span key={w} className={w === wheel ? "is-mine" : ""}>{w} <b>{found ? `${found.mm.toFixed(1)}mm` : "안 잼"}</b></span>;
        })}</p>
        <p className="dim">굵은 선은 {wheel}, 가는 회색 선은 다른 바퀴입니다. 옅은 띠는 측정 오차 {ERROR_MM}mm입니다. 가로선은 타이어 회사가 교체를 권하는 3mm와 마모 한계 1.6mm입니다.{ahead && " 점선은 지금 속도로 어림한 값입니다."}</p>
      </figcaption>
    </figure>
  );
}
