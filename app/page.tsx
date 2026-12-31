import type { Metadata } from "next";
import { CheckFlow } from "./_components/CheckFlow";
import { Finding } from "./_components/Finding";
import { HowTo } from "./_components/HowTo";
import { WINTER_PAGES, Source } from "./_components/Source";
import { snowByRegion } from "@/lib/forecast";
import { today } from "@/lib/check/dates";
import { ThisWeek, WeekLine } from "./_components/ThisWeek";
import { replacementCriteria } from "@/lib/tires/criteria";
import { weeksNow } from "@/lib/genrank/live";
import { shopChangeTotal, shopShiftByRegion } from "@/lib/tires/list";
import { loadStatus, period } from "@/lib/tires/store";
import { tallyAnswers } from "@/lib/tires/tally";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** 눈 예보를 3시간마다 새로 그린다. */
export const revalidate = 10800;

export default async function Page() {
  const { weeks, live } = await weeksNow();
  const status = loadStatus();
  const { all } = tallyAnswers(weeks);
  const source = weeks.length > 0 && <Source period={period(weeks)} pages={WINTER_PAGES} />;
  return (
    <main>
      <CheckFlow
        snow={await snowByRegion()}
        intro={<header><h1>내 타이어,<br />바꿀 때가 됐을까?</h1><p className="lead">카드 두 장으로 네 바퀴의 홈 깊이를 재고, 바꿀 때면 가까운 가게를 찾습니다.</p>{all.total > 0 && all.method === 0 && <p className="hook">AI 답변 <b>{all.total}편</b> 중 홈 깊이 재는 법을 말한 답은 <b>0편</b>이라, 카드로 재게 했습니다. <a href="/answers">근거 보기</a></p>}</header>}
        updates={<WeekLine weeks={weeks} />}
        weekList={weeks.map((w) => w.week)} shopShift={shopShiftByRegion()}
        week={<ThisWeek weeks={weeks} checked={status?.ok ? today(new Date(status.checkedAt)) : null} live={live} shops={shopChangeTotal()} source={source} />}
        criteria={replacementCriteria(weeks)} howTo={<HowTo />}
        source={source}
        finding={<Finding weeks={weeks} source={source} />}
      />
      <footer>
        <p>참고용 측정입니다. 공기압, 제조일, 균열은 알 수 없습니다. 닳은 모양은 홈 세 줄을 적었을 때만 알려 줍니다. 3mm 근처라면 정비소에서 게이지로 확인하세요.</p>
        <p>사진은 이 휴대폰 안에서만 계산하고 보내지 않습니다. 측정값과 고른 지역은 이 브라우저에만 남습니다.</p>
        <p><a href="/test">카드로 잰 값이 맞는지 시험하는 도구</a></p>
      </footer>
    </main>
  );
}
