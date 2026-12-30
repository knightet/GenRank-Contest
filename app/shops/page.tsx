import type { Metadata } from "next";
import { DAEJEON_PAGES, NoData, Source } from "../_components/Source";
import { ShopFinder } from "../_components/ShopFinder";
import { daejeonShops, SHOP_WEEKS } from "@/lib/tires/shops";
import { loadWeeks, period } from "@/lib/tires/store";

export const metadata: Metadata = {
  title: "AI가 말한 대전 타이어 가게",
  description: "“대전 타이어 교체 잘하는 곳”을 물었을 때 AI 서비스들이 이름을 부른 가게와 지도 링크입니다.",
  alternates: { canonical: "/shops" },
};

export default function ShopsPage() {
  const weeks = loadWeeks().slice(0, SHOP_WEEKS);
  const shops = daejeonShops(weeks);
  return (
    <main>
      <header>
        <h1>대전 타이어 가게</h1>
        <p>“대전 타이어 교체 잘하는 곳 추천해 줘”라고 물었을 때 AI들이 이름을 부른 곳입니다. 가기 전에 지도에서 영업시간을 확인하세요.</p>
      </header>
      {weeks.length === 0 ? (
        <NoData />
      ) : (
        <>
          <Source period={period(weeks)} pages={DAEJEON_PAGES} />
          {shops.length > 0 ? <ShopFinder shops={shops} /> : <p className="empty">이 기간의 답변에는 가게 이름이 없었습니다.</p>}
        </>
      )}
      <footer><p>가게의 품질을 평가하거나 보증하지 않습니다. AI 답변에 이름이 나왔다는 사실만 보여 줍니다.</p></footer>
    </main>
  );
}
