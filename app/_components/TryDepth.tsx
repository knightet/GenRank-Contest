"use client";

import { useState, type ReactNode } from "react";
import { gradeOf } from "@/lib/check/grade";
import { compareDepth, type Criterion } from "@/lib/tires/criteria";

const MAX_MM = 8;
const START_MM = 3;
/** 그림에서 1mm의 길이 */
const PX = 13;
const TOP = 46;

/** 홈 깊이를 움직여 보며 AI들의 판정이 갈리는 것을 본다. 잰 값이 아니다. */
export function TryDepth({ criteria, source }: { criteria: Criterion[]; source: ReactNode }) {
  const [mm, setMm] = useState(START_MM);
  const grade = gradeOf(mm);
  const { total, replace } = compareDepth(criteria, mm);
  const limits = criteria.flatMap((c) => (c.mm === null ? [] : c.services.flatMap((s) => Array.from({ length: s.answers }, (_, i) => ({ id: `${c.mm}-${s.name}-${i}`, mm: c.mm!, service: s.name })))));
  const floor = TOP + MAX_MM * PX;
  const surface = floor - mm * PX;
  return (
    <section className={`try grade-${grade.id}`} aria-label="홈 깊이를 움직여 보기">
      <div className="try-view">
        <svg viewBox="0 0 200 180" aria-hidden="true">
          <path className="try-tire" d={`M24 ${surface}H40V${floor}H64V${surface}H84V${floor}H138V${surface}H160V${floor}H188V${surface}H200V180H24Z`} />
          <rect className="try-back" x="97" y={floor - 104} width="34" height="104" rx="4" />
          <rect className="try-front" x="91" y={surface - 104} width="34" height="104" rx="4" />
          <path className="try-gap" d={`M4 ${surface}H20M4 ${floor}H20M12 ${surface}V${floor}`} />
        </svg>
        <p><strong>{mm.toFixed(1)}</strong>mm<br /><b className="grade-name">{grade.name}</b></p>
      </div>
      <label>
        <span>밀어서 홈 깊이를 바꿔 보세요</span>
        <input type="range" min={1} max={MAX_MM} step={0.1} value={mm} onChange={(e) => setMm(Number(e.target.value))} aria-valuetext={`${mm.toFixed(1)}mm, ${grade.name}`} />
      </label>
      {total > 0 && (
        <>
          <p aria-live="polite">AI 답변 {total}편 중 <b>{replace}편은 교체</b>, {total - replace}편은 아직</p>
          <ul>
            {limits.map((l) => (
              <li key={l.id} className={mm <= l.mm ? "on" : ""}><span className="sr">{l.service} 기준 </span>{l.mm}<span className="sr">mm, {mm <= l.mm ? "교체" : "아직"}</span></li>
            ))}
          </ul>
        </>
      )}
      <a className="button primary wide" href="#measure">내 타이어는 몇 mm인지 재기</a>
      {total > 0 && source}
    </section>
  );
}
