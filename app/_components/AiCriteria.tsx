import { korean } from "@/lib/check/dates";
import { questionPage } from "@/lib/genrank/pages";
import { EMPTY } from "@/lib/notices";
import { Fragment } from "react";
import { compareDepth, type Criterion } from "@/lib/tires/criteria";

const SCALE_MAX_MM = 6;
/** 사진 측정이 이만큼은 어긋날 수 있다고 본다. */
const ERROR_MM = 0.5;
const percent = (mm: number) => `${(Math.min(mm, SCALE_MAX_MM) / SCALE_MAX_MM) * 100}%`;

function verdict(depth: number, mm: number | null) {
  if (mm === null) return <span className="dim">비교 못 함</span>;
  const close = Math.abs(depth - mm) <= ERROR_MM && <small> 오차 안</small>;
  return depth <= mm ? <><b className="replace">교체</b>{close}</> : <>아직{close}</>;
}

/** AI 답변마다 다른 교체 기준을 보여 주고, 측정값이 있으면 기준마다 비교한다. */
export function AiCriteria({ criteria, depth }: { criteria: Criterion[]; depth?: number }) {
  const measured = depth !== undefined;
  const numbered = criteria.filter((c) => c.mm !== null);
  if (criteria.length === 0) return <p className="empty">{EMPTY.noCriteria}</p>;
  const { total, replace, notYet } = compareDepth(criteria, depth ?? 0);
  return (
    <>
      {measured && total > 0 && (
        <p className="fact">
          내 타이어 {depth.toFixed(1)}mm는 숫자로 기준을 말한 답변 {total}편 중 <strong>{replace}편의 기준으로는 교체</strong>, {notYet}편의 기준으로는 아직입니다.
        </p>
      )}
      {numbered.length > 0 && (
        <div className="scale" aria-hidden="true">
          {numbered.map((c) => <span key={c.mm} className="limit" style={{ left: percent(c.mm!) }} />)}
          {measured && <span className="mine" style={{ left: percent(depth) }}>내 타이어</span>}
          <span className="end">0mm</span><span className="end">{SCALE_MAX_MM}mm</span>
        </div>
      )}
      <table>
        <thead><tr><th>AI가 말한 교체 기준</th><th>답변</th>{measured && <th>내 타이어</th>}</tr></thead>
        <tbody>
          {criteria.map((c) => (
            <Fragment key={c.mm ?? "half"}>
              <tr className={c.example ? "with-quote" : ""}>
                <td>
                  {c.mm === null ? "새 타이어의 절반" : `${c.mm.toFixed(1)}mm`}
                  <br /><small>{c.services.map((s) => `${s.name} ${s.answers}편`).join(", ")}</small>
                </td>
                <td>{c.answers}편</td>
                {measured && <td>{verdict(depth, c.mm)}</td>}
              </tr>
              {c.example && (
                <tr>
                  <td colSpan={measured ? 3 : 2}>
                    <blockquote>
                      “{c.example.quote}”
                      <cite>{c.example.service}, {korean(c.example.week)} 주 · <a href={questionPage(c.example.slug)} target="_blank" rel="noreferrer">GenRank.com 질문</a></cite>
                    </blockquote>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {measured && criteria.some((c) => c.mm === null) && <p className="dim">“새 타이어의 절반”은 내 타이어가 새것일 때의 깊이를 알아야 비교할 수 있습니다.</p>}
    </>
  );
}
