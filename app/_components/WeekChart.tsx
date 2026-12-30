import { korean } from "@/lib/check/dates";
import type { WeekCount } from "@/lib/tires/findings";

/** 주마다 홈 깊이나 마모를 말한 답변 수. 0편인 주는 빈 칸으로 드러낸다. */
export function WeekChart({ counts }: { counts: WeekCount[] }) {
  const max = Math.max(1, ...counts.map((c) => c.depth));
  // 날짜는 처음, 0편이 시작된 주, 마지막에만 적는다.
  const labels = new Set([0, counts.findIndex((c) => c.depth === 0), counts.length - 1]);
  return (
    <ol className="weeks" aria-label="주별 홈 깊이를 말한 답변 수">
      {counts.map((c, i) => (
        <li key={c.week} className={c.depth === 0 ? "none" : ""}>
          <span className="count">{c.depth}<span className="sr">편, 답변 {c.total}편 중</span></span>
          <span className="bar" style={{ height: `${(c.depth / max) * 88}px` }} />
          <span className={labels.has(i) ? "when" : "when sr"}>{korean(c.week)}</span>
        </li>
      ))}
    </ol>
  );
}
