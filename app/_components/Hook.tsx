import { korean } from "@/lib/check/dates";
import { quietPeriod } from "@/lib/tires/findings";
import { tallyAnswers } from "@/lib/tires/tally";
import type { WeekFile } from "@/lib/tires/types";

/**
 * 첫 화면 제목 아래에서 카드로 재게 한 까닭을 숫자로 말한다. 숫자는 모두 받은 답변에서 센다.
 * 새 측정 주에 홈 깊이를 말한 답이 다시 나오면 "0편"이 틀린 말이 되므로, 재는 법을 센 문구로 바뀐다.
 */
export function Hook({ weeks }: { weeks: WeekFile[] }) {
  const quiet = quietPeriod(weeks);
  const { all } = tallyAnswers(weeks);
  if (!quiet && (all.total === 0 || all.method > 0)) return null;
  return (
    <p className="hook">
      {quiet ? (
        <>홈 깊이나 마모 한계를 말한 AI 답변은 {quiet.before.total}편 중 {quiet.before.depth}편이었는데, {korean(quiet.from)} 주부터는 <b>{quiet.quiet.total}편 중 {quiet.quiet.depth}편</b>입니다. 그래서 카드로 직접 재게 했습니다.</>
      ) : (
        <>AI 답변 <b>{all.total}편</b> 중 홈 깊이 재는 법을 말한 답은 <b>0편</b>이라, 카드로 재게 했습니다.</>
      )}{" "}
      <a href="/answers">근거 보기</a>
    </p>
  );
}
