import type { ReactNode } from "react";
import { SnowVsAnswers } from "./SnowVsAnswers";
import { WeekChart } from "./WeekChart";
import { daysUntil, korean } from "@/lib/check/dates";
import { coldSpread } from "@/lib/cold";
import { COLD } from "@/lib/coldFile";
import { regionNames } from "@/lib/regions";
import { sevenSaid } from "@/lib/tires/seven";
import { questionPage } from "@/lib/genrank/pages";
import { depthByWeek, quietPeriod, saidInstead, WINTER_SLUG } from "@/lib/tires/findings";
import { tallyAnswers } from "@/lib/tires/tally";
import type { WeekFile } from "@/lib/tires/types";

export function Finding({ weeks, source }: { weeks: WeekFile[]; source: ReactNode }) {
  const quiet = quietPeriod(weeks);
  if (!quiet) return null;
  const { all } = tallyAnswers(weeks);
  const seven = sevenSaid(weeks);
  const spread = coldSpread(COLD.regions);
  return (
    <section>
      <h2>눈 오는 철이 되자 AI 답변에서 “몇 mm”가 사라졌습니다</h2>
      <p className="fact">{korean(quiet.from)} 주부터 {quiet.quiet.weeks}주 동안 AI의 타이어 답변 {quiet.quiet.total}편 중 홈 깊이나 마모 한계를 말한 답변은 <strong>{quiet.quiet.depth}편</strong>입니다. 그전 {quiet.before.weeks}주에는 {quiet.before.total}편 중 {quiet.before.depth}편이었습니다.</p>
      <WeekChart counts={depthByWeek(weeks)} />
      {source}
      <SnowVsAnswers weeks={weeks} />
      <h3>그동안 AI가 대신 한 말</h3>
      {saidInstead(weeks, quiet.from).map((s) => (
        <blockquote key={s.service}>“{s.quote}”<cite>{s.service}, {korean(s.week)} 주 · <a href={questionPage(WINTER_SLUG)} target="_blank" rel="noreferrer">GenRank.com 질문</a></cite></blockquote>
      ))}
      <p>겨울 타이어를 언제 낄지는 말했습니다. 마모를 확인하라는 답변도 {quiet.wearOnly}편 있었습니다. 하지만 몇 mm가 남았을 때 바꿔야 하는지는 한 편도 말하지 않았습니다.</p>
      <h3>재는 방법은 {all.method === 0 ? "처음부터 없었습니다" : `${all.method}편만 말했습니다`}</h3>
      <p>{weeks.length}주 동안의 답변 {all.total}편 중 동전이나 게이지로 홈 깊이를 재는 방법을 말한 답변은 <b>{all.method}편</b>입니다. 기준을 들어도 내 타이어가 몇 mm인지 모르면 쓸 수 없어, 이 사이트는 카드 두 장으로 잽니다.</p>
      {spread && seven.said > 0 && <>
        <h3>7도는 지역마다 {daysUntil(spread.earliest.date, spread.latest.date)}일 달랐습니다</h3>
        <p>답변 {seven.total}편 중 <b>{seven.said}편</b>이 겨울 타이어로 바꿀 기온을 7도로 말했습니다. 하루 평균 기온이 처음 7도 밑으로 내려간 날은 {regionNames(spread.earliest.slugs)}에서 {korean(spread.earliest.date)}, {regionNames(spread.latest.slugs)}에서 {korean(spread.latest.date)}입니다. <a href="/shops#cold">지역별 날짜 보기</a></p>
      </>}
      <a className="button wide" href="/answers">AI가 실제로 한 말 보기</a>
    </section>
  );
}
