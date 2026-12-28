"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { korean, nextCheck, parseDate, today } from "@/lib/check/dates";
import { gradeOf, needsGauge } from "@/lib/check/grade";
import { addReading, changeText, parseHistory, shallowest, WHEELS, wheelStates, type Reading, type Wheel } from "@/lib/check/history";
import type { Criterion } from "@/lib/tires/criteria";
import { AiCriteria } from "./AiCriteria";
import { CardMeasure } from "./CardMeasure";

const STORAGE_KEY = "tire-checks-v1";

function NextCheck({ suggested, now }: { suggested: string; now: string }) {
  const [date, setDate] = useState(suggested < now ? now : suggested);
  const valid = parseDate(date) !== null && date >= now;
  return (
    <section>
      <h2>다음 점검일</h2>
      <label className="field">
        다시 잴 날
        <input type="date" value={date} min={now} onChange={(e) => setDate(e.target.value)} />
      </label>
      {valid ? (
        <a className="button wide" href={`/check/calendar?date=${date}`}>{korean(date)}을 달력에 넣기</a>
      ) : (
        <p className="warn">오늘이나 그 뒤의 날짜를 골라 주세요.</p>
      )}
      <p className="dim">교체할 때가 가까우면 2주 뒤, 아니면 한 달 뒤를 먼저 적어 둡니다. 눈 예보가 있으면 더 일찍 재세요.</p>
    </section>
  );
}

/** source, shops: 측정값이 있을 때만 보여 줄 GenRank 출처와 대전 가게 목록 */
export function CheckFlow({ criteria, source, shops }: { criteria: Criterion[]; source: ReactNode; shops: ReactNode }) {
  const [history, setHistory] = useState<Reading[]>([]);
  const [now, setNow] = useState("");
  const [wheel, setWheel] = useState<Wheel>(WHEELS[0]);
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState("");
  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    setNow(today());
    try {
      setHistory(parseHistory(localStorage.getItem(STORAGE_KEY)));
    } catch {
      // 저장소를 막아 둔 브라우저에서는 기록 없이 시작한다.
    }
  }, []);

  function store(next: Reading[]) {
    setHistory(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setMessage("");
    } catch {
      setMessage("이 브라우저에 기록을 저장하지 못했습니다. 화면을 닫으면 값이 사라집니다.");
    }
  }

  function save(mm: number) {
    const date = today();
    const next = addReading(history, { wheel, mm, date });
    store(next);
    setNow(date);
    setWheel(wheelStates(next).find((s) => !s.current)?.wheel ?? wheel);
    setRound(round + 1);
    top.current?.scrollIntoView();
  }

  function choose(w: Wheel) {
    if (w === wheel) return;
    setWheel(w);
    setRound(round + 1);
  }

  const states = wheelStates(history);
  const worst = shallowest(states);
  const grade = worst && gradeOf(worst.mm);
  const left = states.filter((s) => !s.current).length;

  return (
    <>
      <section ref={top} aria-label="네 바퀴">
        <div className="wheels" role="group" aria-label="잴 바퀴">
          {states.map(({ wheel: w, current, previous }) => {
            const g = current && gradeOf(current.mm);
            return (
              <button key={w} type="button" aria-pressed={w === wheel} className={g ? `grade-${g.id}` : ""} onClick={() => choose(w)}>
                <span>{w}</span>
                {current && g ? (
                  <><strong>{current.mm.toFixed(1)}mm</strong><span className="grade-name">{g.name}</span></>
                ) : (
                  <span className="dim">{previous ? `${korean(previous.date)} ${previous.mm.toFixed(1)}mm` : "아직"}</span>
                )}
              </button>
            );
          })}
        </div>
        {message && <p className="warn" role="alert">{message}</p>}
      </section>

      {worst && grade && (
        <section className={`verdict-box grade-${grade.id}`} aria-live="polite">
          <h2><span className="grade-name">{grade.name}</span></h2>
          <p>가장 얕은 {worst.wheel} 바퀴가 {worst.mm.toFixed(1)}mm입니다. {grade.advice}</p>
          {needsGauge(worst.mm) && <p><b>사진으로 잰 값이라 어긋날 수 있습니다. 가게에서 게이지로 꼭 확인하세요.</b></p>}
          <ul>
            {states.map(({ wheel: w, current, previous }) => current && previous && <li key={w}>{w}: {changeText(current.mm, previous.mm)}</li>)}
          </ul>
          <p className="dim">{korean(worst.date)}에 잰 값{left > 0 && ` · 아직 재지 않은 바퀴 ${left}개`}</p>
        </section>
      )}

      {worst && criteria.length > 0 && (
        <section>
          <h2>AI가 말한 기준과 비교</h2>
          <AiCriteria criteria={criteria} depth={worst.mm} />
          {source}
        </section>
      )}

      <section aria-label="측정">
        <h2>{wheel} 바퀴 재기</h2>
        <p className="dim">안쪽과 바깥쪽 홈의 깊이가 다를 수 있으니, 가장 많이 닳은 홈을 재세요.</p>
        <CardMeasure key={round}>
          {(mm) => <button type="button" className="primary wide" onClick={() => save(mm)}>{wheel}에 저장</button>}
        </CardMeasure>
      </section>

      {worst && grade && now && (
        <>
          <NextCheck key={`${worst.date}-${grade.id}`} suggested={nextCheck(worst.date, grade.id)} now={now} />
          {shops}
          <button type="button" className="small" onClick={() => confirm("이 휴대폰에 저장한 측정값을 모두 지울까요?") && store([])}>측정값 모두 지우기</button>
        </>
      )}
    </>
  );
}
