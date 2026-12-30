import type { Metadata } from "next";
import { CheckFlow } from "./_components/CheckFlow";
import { HowTo } from "./_components/HowTo";
import { ShopFinder } from "./_components/ShopFinder";
import { ALL_PAGES, DAEJEON_PAGES, NoData, Source } from "./_components/Source";
import { WeekChart } from "./_components/WeekChart";
import { korean } from "@/lib/check/dates";
import { replacementCriteria } from "@/lib/tires/criteria";
import { depthByWeek, quietPeriod } from "@/lib/tires/findings";
import { daejeonShops, SHOP_WEEKS } from "@/lib/tires/shops";
import { loadWeeks, period } from "@/lib/tires/store";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  const weeks = loadWeeks();
  const shopWeeks = weeks.slice(0, SHOP_WEEKS);
  const quiet = quietPeriod(weeks);
  const source = weeks.length > 0 && <Source period={period(weeks)} pages={ALL_PAGES} />;
  return (
    <main>
      <header>
        <h1>내 타이어,<br />바꿀 때가 됐을까?</h1>
        <p>카드 두 장을 홈에 꽂았다 빼서 찍으면 됩니다.</p>
      </header>
      <CheckFlow
        criteria={replacementCriteria(weeks)}
        howTo={<HowTo />}
        source={source}
        finding={
          quiet && (
            <section>
              <h2>AI에게 물어도 이 말은 빠져 있습니다</h2>
              <p className="fact">{korean(quiet.from)} 주부터 {quiet.quiet.weeks}주 동안 AI의 타이어 답변 {quiet.quiet.total}편 중 홈 깊이나 마모 한계를 말한 답변은 <strong>{quiet.quiet.depth}편</strong>입니다.</p>
              <WeekChart counts={depthByWeek(weeks)} />
              {source}
              <a className="button wide" href="/answers">AI가 실제로 한 말 보기</a>
            </section>
          )
        }
        shops={
          <section>
            <h2>대전 타이어 가게</h2>
            <p>AI에게 대전 타이어 가게를 물었을 때 이름이 나온 곳입니다. 가기 전에 지도에서 영업시간을 확인하세요.</p>
            {shopWeeks.length > 0 ? (
              <>
                <Source period={period(shopWeeks)} pages={DAEJEON_PAGES} />
                <ShopFinder shops={daejeonShops(shopWeeks)} />
              </>
            ) : (
              <NoData />
            )}
          </section>
        }
      />
      <footer>
        <p>참고용 측정입니다. 공기압, 제조일, 편마모, 균열은 알 수 없습니다. 3mm 근처라면 정비소에서 게이지로 확인하세요.</p>
        <p>사진은 이 휴대폰 안에서만 계산하고 보내지 않습니다. 측정값은 이 브라우저에만 남습니다.</p>
      </footer>
    </main>
  );
}
