import { daysUntil, korean } from "@/lib/check/dates";
import { coldSpread, coldSteps, WINTER_TEMP } from "@/lib/cold";
import { COLD } from "@/lib/coldFile";
import { questionPage } from "@/lib/genrank/pages";
import { REGIONS, regionNames as names } from "@/lib/regions";
import { sevenSaid, type SevenPeriod } from "@/lib/tires/seven";
import { period } from "@/lib/tires/store";
import type { WeekFile } from "@/lib/tires/types";
import { Source, WINTER_PAGES } from "./Source";


function Quote({ said }: { said: SevenPeriod }) {
  return <blockquote>“{said.quote}”<cite>{said.service}, {korean(said.week)} 주 · <a href={questionPage(said.slug)} target="_blank" rel="noreferrer">GenRank.com 질문</a></cite></blockquote>;
}

/** AI가 말한 7도를 지역마다 실제로 그 기온이 된 날로 바꿔 보여 준다. */
export function ColdMap({ weeks }: { weeks: WeekFile[] }) {
  const seven = sevenSaid(weeks);
  const spread = coldSpread(COLD.regions);
  if (!spread || seven.said === 0) return null;
  const steps = coldSteps(COLD.regions);
  const gap = daysUntil(spread.earliest.date, spread.latest.date);
  const never = Object.entries(COLD.regions).filter(([, d]) => !d.stay).map(([slug]) => slug);
  const rows = [...REGIONS].sort((a, b) => (COLD.regions[a.slug]?.first ?? "9").localeCompare(COLD.regions[b.slug]?.first ?? "9") || a.name.localeCompare(b.name, "ko"));
  return (
    <section id="cold">
      <h2>AI는 {WINTER_TEMP}도라고 했습니다. 그날은 지역마다 {gap}일 달랐습니다</h2>
      <div className="pair">
        <div>
          <p className="fact">AI의 타이어 답변 {seven.total}편 중 <strong>{seven.said}편</strong>이 겨울 타이어로 바꿀 기온을 {WINTER_TEMP}도로 말했습니다.{seven.earliest && seven.end && <> 시기를 함께 적은 문장 {seven.periods.length}개는 {seven.earliest.from.label}부터 {seven.end.label}까지 갈렸습니다.</>}</p>
          <p>하루 평균 기온이 처음 {WINTER_TEMP}도 밑으로 내려간 날은 {names(spread.earliest.slugs)}에서 <b>{korean(spread.earliest.date)}</b>, {names(spread.latest.slugs)}에서 <b>{korean(spread.latest.date)}</b>입니다.{never.length > 0 && <> {names(never)}에서는 {korean(COLD.to)}까지 7일 내내 {WINTER_TEMP}도 밑인 적이 없습니다.</>} 전국에 날짜 하나를 말하면 맞지 않는 지역이 생깁니다.</p>
          {seven.earliest && <Quote said={seven.earliest} />}
          {seven.latest && seven.latest !== seven.earliest && <Quote said={seven.latest} />}
          <Source period={period(weeks)} pages={WINTER_PAGES} />
        </div>
        <div>
          <ul className="region-map cold-map">
            {REGIONS.map((r) => {
              const first = COLD.regions[r.slug]?.first;
              return (
                <li key={r.slug} style={{ gridColumn: r.col, gridRow: r.row }}>
                  <a href={`/shops/${r.slug}`} data-step={steps[r.slug] ?? "none"} title={first ? `${r.name} ${korean(first)}` : `${r.name} 아직`}>
                    {r.name}<small><span className="sr">, </span>{first ? `${Number(first.slice(5, 7))}/${Number(first.slice(8))}` : "아직"}</small>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="source">칸의 날짜는 하루 평균 기온이 처음 {WINTER_TEMP}도 밑으로 내려간 날이고, 바탕과 색이 많이 다른 칸일수록 이릅니다. {korean(COLD.from)}부터 {korean(COLD.to)}까지의 기록 · 날씨: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0)</p>
          <details>
            <summary>지역별 날짜 모두 보기</summary>
            <div className="scroll">
              <table>
                <thead><tr><th>지역</th><th>처음 {WINTER_TEMP}도 밑</th><th>7일 내내 {WINTER_TEMP}도 밑</th></tr></thead>
                <tbody>
                  {rows.map((r) => {
                    const d = COLD.regions[r.slug];
                    return <tr key={r.slug}><td><a href={`/shops/${r.slug}`}>{r.name}</a></td><td>{d?.first ? korean(d.first) : "아직"}</td><td>{d?.stay ? korean(d.stay) : "아직"}</td></tr>;
                  })}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
