import { EMPTY } from "@/lib/notices";
import type { Metadata } from "next";
import { RegionChange } from "../../_components/RegionChange";
import { RegionMap } from "../../_components/RegionMap";
import { ShopFinder } from "../../_components/ShopFinder";
import { NoData, regionPages, Source } from "../../_components/Source";
import { Weather } from "../../_components/Weather";
import { REGIONS, regionOf } from "@/lib/regions";
import { shareImage } from "@/lib/site";
import { regionShops, shopChange } from "@/lib/tires/shops";
import { loadShopWeeks, period } from "@/lib/tires/store";

type Props = { params: Promise<{ region: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => REGIONS.map(({ slug }) => ({ region: slug }));

async function load(params: Props["params"]) {
  const region = regionOf((await params).region)!;
  const weeks = loadShopWeeks(region.slug);
  return { region, weeks, shops: regionShops(weeks, region.name) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { region, shops } = await load(params);
  return {
    title: `AI가 말한 ${region.name} 타이어 가게 ${shops.length}곳`,
    description: `AI에게 ${region.name} 타이어 가게를 물었을 때 이름이 나온 ${shops.length}곳과 지도 링크, ${region.name} 7일 눈 예보입니다.`,
    alternates: { canonical: `/shops/${region.slug}` },
    openGraph: shareImage(region),
  };
}

export default async function RegionPage({ params }: Props) {
  const { region, weeks, shops } = await load(params);
  return (
    <main>
      <div className="pair">
      <header>
      <h1>{region.name}<br />타이어 가게</h1>
      <p>AI들에게 {region.name} 타이어 가게를 물었을 때 이름이 나온 곳입니다. 가기 전에 지도에서 영업시간을 확인하세요.</p>
      {weeks.length > 0 && <Source period={period(weeks)} pages={regionPages(region)} />}
      </header>
      <Weather region={region} />
      </div>
      <RegionChange region={region.name} change={shopChange(weeks)} />
      {weeks.length === 0 ? <NoData /> : shops.length > 0 ? <ShopFinder shops={shops} region={region.slug} /> : <p className="empty">{EMPTY.noShopNames}</p>}
      <a className="button primary wide" href="/">가기 전에 내 타이어 재기</a>
      <section>
        <h2>다른 지역</h2>
        <RegionMap initial={null} selected={region.slug} />
      </section>
      <footer><p>가게의 품질을 평가하거나 보증하지 않습니다. AI 답변에 이름이 나왔다는 사실만 보여 줍니다.</p></footer>
    </main>
  );
}
