import { addDays, korean } from "@/lib/check/dates";
import { SNOW_DAY_CM, snowBetween, snowByWeek } from "@/lib/cold";
import { COLD } from "@/lib/coldFile";
import { quietPeriod } from "@/lib/tires/findings";
import type { WeekFile } from "@/lib/tires/types";

/**
 * AI 답변에서 "몇 mm"가 사라진 주들에 실제로 눈이 얼마나 왔는지. GenRank.com 답변과 Open-Meteo 눈 기록을 같은 주끼리 맞춘다.
 * 눈 기록이 없거나 조용한 기간이 없으면 그리지 않는다.
 */
export function SnowVsAnswers({ weeks }: { weeks: WeekFile[] }) {
  const quiet = quietPeriod(weeks);
  const snow = COLD.snow;
  if (!quiet || !snow) return null;
  const list = weeks.map((w) => w.week).sort();
  const lastDay = addDays(list.at(-1)!, 6);
  const to = lastDay < COLD.to ? lastDay : COLD.to;
  const after = snowBetween(snow, quiet.from, to);
  const before = snowBetween(snow, list[0], addDays(quiet.from, -1));
  if (after.days === 0) return null;
  const counts = snowByWeek(snow, list, to);
  const max = Math.max(1, ...counts.map((c) => c.days));
  const labels = new Set([0, counts.findIndex((c) => c.week === quiet.from), counts.length - 1]);
  return (
    <>
      <p className="chart-cap">같은 주에 눈이 {SNOW_DAY_CM}cm 넘게 온 날 ({Object.keys(snow).length}개 지역에서 센 합)</p>
      <ol className="weeks snowy" aria-label="주별 눈 온 날 수">
        {counts.map((c, i) => (
          <li key={c.week} className={c.days === 0 ? "none" : ""}>
            <span className="count">{c.days}<span className="sr">번</span></span>
            <span className="bar" style={{ height: `${(c.days / max) * 56}px` }} />
            <span className={labels.has(i) ? "when" : "when sr"}>{korean(c.week)}</span>
          </li>
        ))}
      </ol>
      <p>
        “몇 mm”가 사라진 {quiet.quiet.weeks}주 동안 {Object.keys(snow).length}개 지역 중 <b>{after.regions}곳</b>에 눈이 {SNOW_DAY_CM}cm 넘게 온 날이 모두 <b>{after.days}번</b> 있었습니다. 그전 {quiet.before.weeks}주에는 {before.days}번이었습니다. 눈이 잦아진 때와 AI가 mm를 말하지 않게 된 때가 겹칩니다.
      </p>
      <p className="source">눈 기록 {korean(to)}까지 · 날씨: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0)</p>
    </>
  );
}
