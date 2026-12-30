import { DAEJEON_PAGES, NoData, Source } from "./Source";
import { ShopFinder } from "./ShopFinder";
import { daejeonShops, SHOP_WEEKS } from "@/lib/tires/shops";
import { period } from "@/lib/tires/store";
import type { WeekFile } from "@/lib/tires/types";

export function ShopSection({ weeks }: { weeks: WeekFile[] }) {
  const recent = weeks.slice(0, SHOP_WEEKS);
  return (
    <section id="shops">
      <h2>대전 타이어 가게</h2>
      <p>AI에게 대전 타이어 가게를 물었을 때 이름이 나온 곳입니다. 가기 전에 지도에서 영업시간을 확인하세요.</p>
      {recent.length > 0 ? (
        <>
          <Source period={period(recent)} pages={DAEJEON_PAGES} />
          <ShopFinder shops={daejeonShops(recent)} />
        </>
      ) : (
        <NoData />
      )}
    </section>
  );
}
