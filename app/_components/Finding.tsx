import type { ReactNode } from "react";
import { WeekChart } from "./WeekChart";
import { korean } from "@/lib/check/dates";
import { depthByWeek, quietPeriod } from "@/lib/tires/findings";
import type { WeekFile } from "@/lib/tires/types";

export function Finding({ weeks, source }: { weeks: WeekFile[]; source: ReactNode }) {
  const quiet = quietPeriod(weeks);
  if (!quiet) return null;
  return (
    <section>
      <h2>AI에게 물어도 이 말은 빠져 있습니다</h2>
      <p className="fact">{korean(quiet.from)} 주부터 {quiet.quiet.weeks}주 동안 AI의 타이어 답변 {quiet.quiet.total}편 중 홈 깊이나 마모 한계를 말한 답변은 <strong>{quiet.quiet.depth}편</strong>입니다. 그전 {quiet.before.weeks}주에는 {quiet.before.total}편 중 {quiet.before.depth}편이었습니다.</p>
      <WeekChart counts={depthByWeek(weeks)} />
      {source}
      <a className="button wide" href="/answers">AI가 실제로 한 말 보기</a>
    </section>
  );
}
