import type { Metadata } from "next";
import { NoData, Source } from "../_components/Source";
import { daejeonShops, kakaoMapUrl, naverMapUrl, SHOP_WEEKS, type Shop } from "@/lib/tires/shops";
import { loadWeeks, period } from "@/lib/tires/store";

export const metadata: Metadata = {
  title: "대전 타이어 가게 — 동전 하나, 겨울 타이어",
  description: "“대전 타이어 교체 잘하는 곳”을 물었을 때 AI 서비스들이 이름을 부른 가게와 지도 링크입니다.",
};

function ShopList({ title, note, shops }: { title: string; note: string; shops: Shop[] }) {
  if (shops.length === 0) return null;
  return (
    <section>
      <h2>{title} <small>{shops.length}곳</small></h2>
      <p className="dim">{note}</p>
      <ul className="shops">
        {shops.map((s) => (
          <li key={s.name}>
            <h3>{s.name}</h3>
            <p className="dim">{s.services.join(", ")} · 답변 {s.answers}편</p>
            <div className="row">
              <a className="button" href={kakaoMapUrl(s.mapQuery)} target="_blank" rel="noreferrer" aria-label={`${s.name} 카카오맵에서 찾기`}>카카오맵</a>
              <a className="button" href={naverMapUrl(s.mapQuery)} target="_blank" rel="noreferrer" aria-label={`${s.name} 네이버지도에서 찾기`}>네이버지도</a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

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
          <Source period={period(weeks)} href="https://www.genrank.com/ko-kr/r" label="지역 지수" />
          {shops.length === 0 && <p className="empty">이 기간의 답변에는 가게 이름이 없었습니다.</p>}
          <ShopList title="AI 두 곳 이상이 말한 가게" note="이름순입니다. GenRank 순위가 아닙니다." shops={shops.filter((s) => s.services.length > 1)} />
          <ShopList title="AI 한 곳만 말한 가게" note="이름순입니다. 가게가 지금도 있는지 지도에서 먼저 확인하세요." shops={shops.filter((s) => s.services.length === 1)} />
        </>
      )}
      <footer><p>가게의 품질을 평가하거나 보증하지 않습니다. AI 답변에 이름이 나왔다는 사실만 보여 줍니다.</p></footer>
    </main>
  );
}
