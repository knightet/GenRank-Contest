import type { Metadata } from "next";
import { CheckFlow } from "../_components/CheckFlow";
import { HowTo } from "../_components/HowTo";
import { ShopFinder } from "../_components/ShopFinder";
import { NoData, Source } from "../_components/Source";
import { daejeonShops, SHOP_WEEKS } from "@/lib/tires/shops";
import { replacementCriteria } from "@/lib/tires/criteria";
import { loadWeeks, period } from "@/lib/tires/store";
import { tallyAnswers } from "@/lib/tires/tally";

export const metadata: Metadata = {
  title: "내 타이어 — 카드 두 장, 겨울 타이어",
  description: "카드 두 장으로 네 바퀴의 홈 깊이를 재고, 교체할 때인지와 대전 타이어 가게를 확인합니다.",
};

export default function CheckPage() {
  const weeks = loadWeeks();
  const { all } = tallyAnswers(weeks);
  const criteria = replacementCriteria(weeks);
  const limits = criteria.flatMap((c) => c.mm ?? []);
  const source = weeks.length > 0 && <Source period={period(weeks)} href="https://www.genrank.com/ko-kr" label="한국 지수" />;
  const shopWeeks = weeks.slice(0, SHOP_WEEKS);
  return (
    <main>
      <header>
        <h1>카드 두 장으로 재는 내 타이어</h1>
        <p>차에 타기 전에 네 바퀴의 홈 깊이를 재고, 모자라면 대전에서 갈 가게를 찾습니다.</p>
        {weeks.length > 0 && (
          <>
            <p>
              {limits.length > 1 && `AI가 말한 교체 기준은 ${Math.min(...limits)}mm부터 ${Math.max(...limits)}mm까지 갈렸습니다. `}
              타이어 답변 {all.total}편 중 동전이나 게이지로 재는 방법을 말한 답변은 {all.method}편이었습니다. <a href="/answers">어떻게 셌나</a>
            </p>
            {source}
          </>
        )}
      </header>
      <HowTo />
      <CheckFlow
        criteria={criteria}
        source={source}
        shops={
          <section>
            <h2>대전 타이어 가게</h2>
            <p>AI에게 대전 타이어 가게를 물었을 때 이름이 나온 곳입니다. 가기 전에 지도에서 영업시간을 확인하세요.</p>
            {shopWeeks.length > 0 ? (
              <>
                <Source period={period(shopWeeks)} href="https://www.genrank.com/ko-kr/r" label="지역 지수" />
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
