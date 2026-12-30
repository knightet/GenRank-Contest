"use client";

import { useState } from "react";
import { korean, parseDate } from "@/lib/check/dates";
import { shallowest, WHEELS, wheelStates, type Log, type Wheel } from "@/lib/check/history";
import { eventsOf, markReplaced, undoReplaced } from "@/lib/check/log";
import { sideGap, trendText } from "@/lib/check/trend";
import { Backup } from "./Backup";
import { TrendChart } from "./TrendChart";

/** 날짜별 표. 그래프를 보지 않아도 모든 값을 읽을 수 있다. */
function History({ log, open }: { log: Log; open: boolean }) {
  const events = WHEELS.flatMap((w) => eventsOf(log, w));
  const dates = [...new Set(events.map((e) => e.date))].sort().reverse();
  return (
    <details open={open}>
      <summary>날짜별로 모두 보기</summary>
      <div className="scroll">
        <table>
          <thead><tr><th>날짜</th>{WHEELS.map((w) => <th key={w}>{w}</th>)}</tr></thead>
          <tbody>
            {dates.map((date) => (
              <tr key={date}>
                <td>{date}</td>
                {WHEELS.map((w) => <td key={w}>{events.filter((e) => e.date === date && e.wheel === w).map((e) => (e.mm === null ? "교체" : e.mm.toFixed(1))).join(", ") || "-"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** onChange가 없으면(예시 화면) 보기만 한다. */
export function Trend({ log, now, onChange, onImport }: { log: Log; now: string; onChange?: (log: Log) => void; onImport?: (file: Log) => void }) {
  const states = wheelStates(log);
  const [wheel, setWheel] = useState<Wheel>(shallowest(states)?.wheel ?? log.readings[0].wheel);
  const [date, setDate] = useState<string | null>(null);

  const last = log.replaced.filter((r) => r.wheel === wheel).map((r) => r.date).sort().at(-1);
  const valid = date !== null && parseDate(date) !== null && date <= now && (!last || date > last);
  const gap = sideGap(log);

  function choose(w: Wheel) {
    setWheel(w);
    setDate(null);
  }

  return (
    <section id="trend" className="trend">
      <h2>바퀴별 추이</h2>
      <div className="pair">
        <div>
          <div className="wheels" role="group" aria-label="추이를 볼 바퀴">
            {WHEELS.map((w) => <button key={w} type="button" className="small" aria-pressed={w === wheel} onClick={() => choose(w)}>{w}</button>)}
          </div>
          <TrendChart log={log} wheel={wheel} />
        </div>
        <div>
          <p className="fact" aria-live="polite"><b>{wheel}</b> {trendText(log, wheel)}</p>
          {gap && <p>{gap.shallow} 바퀴가 {gap.deep}보다 {gap.mm.toFixed(1)}mm 얕습니다. 측정 오차로 보기 어려운 차이입니다. 정비소에서 휠 정렬과 공기압을 확인해 보세요.</p>}
          {onChange && (date === null ? (
            <div className="row">
              <button type="button" className="small" onClick={() => setDate(now)}>{wheel} 타이어를 바꿨어요</button>
              {last && <button type="button" className="small" onClick={() => onChange(undoReplaced(log, wheel))}>{korean(last)} 교체 표시 취소</button>}
            </div>
          ) : (
            <div className="replace-form">
              <label className="field">{wheel} 타이어를 바꾼 날<input type="date" value={date} max={now} onChange={(e) => setDate(e.target.value)} /></label>
              {!valid && <p className="warn">{last ? `지난 교체일(${korean(last)}) 다음 날부터 오늘까지의 날짜를 골라 주세요.` : "오늘이나 그 전의 날짜를 골라 주세요."}</p>}
              <div className="row">
                <button type="button" className="primary" disabled={!valid} onClick={() => { onChange(markReplaced(log, wheel, date)); setDate(null); }}>교체로 표시</button>
                <button type="button" onClick={() => setDate(null)}>그만두기</button>
              </div>
            </div>
          ))}
          <History log={log} open={!onChange} />
          {onImport && <Backup log={log} now={now} onImport={onImport} />}
        </div>
      </div>
    </section>
  );
}
