import type { ReactNode } from "react";
import { WeekChart } from "./WeekChart";
import { korean } from "@/lib/check/dates";
import { questionPage } from "@/lib/genrank/pages";
import { depthByWeek, quietPeriod, saidInstead, WINTER_SLUG } from "@/lib/tires/findings";
import type { WeekFile } from "@/lib/tires/types";

export function Finding({ weeks, source }: { weeks: WeekFile[]; source: ReactNode }) {
  const quiet = quietPeriod(weeks);
  if (!quiet) return null;
  return (
    <section>
      <h2>눈 오는 철이 되자 AI 답변에서 “몇 mm”가 사라졌습니다</h2>
      <p className="fact">{korean(quiet.from)} 주부터 {quiet.quiet.weeks}주 동안 AI의 타이어 답변 {quiet.quiet.total}편 중 홈 깊이나 마모 한계를 말한 답변은 <strong>{quiet.quiet.depth}편</strong>입니다. 그전 {quiet.before.weeks}주에는 {quiet.before.total}편 중 {quiet.before.depth}편이었습니다.</p>
      <WeekChart counts={depthByWeek(weeks)} />
      {source}
      <h3>그동안 AI가 대신 한 말</h3>
      {saidInstead(weeks, quiet.from).map((s) => (
        <blockquote key={s.service}>“{s.quote}”<cite>{s.service}, {korean(s.week)} 주 · <a href={questionPage(WINTER_SLUG)} target="_blank" rel="noreferrer">GenRank.com 질문</a></cite></blockquote>
      ))}
      <p>겨울 타이어를 언제 낄지는 말했습니다. 마모를 확인하라는 답변도 {quiet.wearOnly}편 있었습니다. 하지만 몇 mm가 남았을 때 바꿔야 하는지는 한 편도 말하지 않았습니다.</p>
      <a className="button wide" href="/answers">AI가 실제로 한 말 보기</a>
    </section>
  );
}
