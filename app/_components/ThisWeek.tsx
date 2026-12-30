import { korean } from "@/lib/check/dates";
import { weekChange } from "@/lib/tires/weekly";
import type { WeekFile } from "@/lib/tires/types";
import type { ReactNode } from "react";
import { SinceVisit } from "./SinceVisit";

const versus = (now: number, before: number | undefined) => (before === undefined ? "" : before === now ? " 지난주와 같습니다." : ` 지난주는 ${before}편이었습니다.`);

/** 첫 화면 제목 아래 한 줄. 다시 온 사람에게는 지난 방문 뒤 달라진 것부터 말한다. */
export function WeekLine({ weeks }: { weeks: WeekFile[] }) {
  const change = weekChange(weeks);
  if (!change) return null;
  return (
    <p className="dim updates">
      <SinceVisit weeks={weeks.map((w) => w.week)} />
      눈 예보는 3시간마다, AI 답변은 매주 월요일에 새로 받습니다. 지금은 {korean(change.week)} 주까지입니다. <a href="#week">이번 주에 달라진 것</a>
    </p>
  );
}

/** 가장 최근 측정 주가 그 앞 주와 무엇이 다른지, 다음에는 언제 바뀌는지 보여 준다. 매주 다시 올 까닭이다. */
export function ThisWeek({ weeks, checked, source }: { weeks: WeekFile[]; checked: string | null; source: ReactNode }) {
  const change = weekChange(weeks);
  if (!change) return null;
  const { now, before, quietWeeks } = change;
  return (
    <section id="week" className="this-week">
      <h2>이번 주에 달라진 것</h2>
      <ul>
        <li>{korean(change.week)} 주의 AI 답변 {now.total}편 중 <b>{now.seven}편</b>이 겨울 타이어로 바꿀 기온을 7도로 말했습니다.{versus(now.seven, before?.seven)}</li>
        <li>
          홈 깊이나 마모 한계를 말한 답은 <b>{now.depth}편</b>입니다.{quietWeeks >= 2 ? ` ${quietWeeks}주째 한 편도 없습니다.` : versus(now.depth, before?.depth)} <a href="/answers">주별 그래프와 근거 문장</a>
        </li>
        <li>눈 예보는 3시간마다 바뀝니다. <a href="#region">내 지역 예보</a>에서 눈 오기 전날 알림을 달력에 넣을 수 있습니다.</li>
      </ul>
      <p>다음 측정 주는 <b>{korean(change.next)} 월요일</b>에 받습니다.{checked && ` GenRank.com API를 마지막으로 확인한 날은 ${korean(checked)}입니다.`}</p>
      <a className="button wide" href={`/calendar?for=weekly&date=${change.next}`}>겨울 동안 매주 월요일 알림을 달력에 넣기</a>
      {source}
    </section>
  );
}
