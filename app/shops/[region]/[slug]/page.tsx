import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapLinks } from "../../../_components/ShopFinder";
import { regionPages, Source } from "../../../_components/Source";
import { korean } from "@/lib/check/dates";
import { brandPage } from "@/lib/genrank/pages";
import { REGIONS, regionOf } from "@/lib/regions";
import { shareImage } from "@/lib/site";
import { hasPage, regionShops, shopHistory } from "@/lib/tires/shops";
import { loadShopWeeks, period } from "@/lib/tires/store";

type Props = { params: Promise<{ region: string; slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () =>
  REGIONS.flatMap(({ slug, name }) => regionShops(loadShopWeeks(slug), name).filter(hasPage).map((s) => ({ region: slug, slug: s.brand })));

async function load(params: Props["params"]) {
  const { region: id, slug: encoded } = await params;
  const slug = decodeURIComponent(encoded);
  const region = regionOf(id)!;
  const weeks = loadShopWeeks(id);
  const shop = regionShops(weeks, region.name).find((s) => s.brand === slug);
  if (!shop) notFound();
  return { region, weeks, shop, slug, history: shopHistory(weeks, shop.name) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { region, shop, slug, history } = await load(params);
  return {
    title: `${shop.name} (${region.name} 타이어)`,
    description: `${region.name} 타이어 가게를 물은 AI 답변 중 ${shop.answers}편, ${history.filter((w) => w.services.length).length}주에 이름이 나왔습니다. 이름을 부른 AI와 지도 링크를 봅니다.`,
    alternates: { canonical: `/shops/${region.slug}/${encodeURIComponent(slug)}` },
    openGraph: shareImage(region),
  };
}

export default async function ShopPage({ params }: Props) {
  const { region, weeks, shop, slug, history } = await load(params);
  const named = history.filter((w) => w.services.length > 0);
  return (
    <main>
      <div className="pair">
      <header>
      <h1>{shop.name}</h1>
      <p className="fact">{region.name} 타이어 가게를 매주 물은 최근 {history.length}주 중 <strong>{named.length}주</strong>에 AI가 이 이름을 불렀습니다.</p>
      <MapLinks shop={shop} />
      <p className="dim">AI가 말한 이름입니다. 지금도 영업하는지 지도에서 먼저 확인하세요.</p>
      </header>
      <section>
        <h2>어느 주에 어느 AI가 불렀나</h2>
        <table className="names">
          <thead><tr><th>측정 주</th><th>이름을 부른 AI</th></tr></thead>
          <tbody>{history.map((w) => <tr key={w.week}><td>{korean(w.week)}</td><td>{w.services.join(", ") || <span className="dim">없음</span>}</td></tr>)}</tbody>
        </table>
        <Source period={period(weeks)} pages={[{ label: shop.name, href: brandPage(slug) }, ...regionPages(region)]} />
      </section>
      </div>
      <a className="button primary wide" href="/">가기 전에 내 타이어 재기</a>
      <a className="button wide" href={`/shops/${region.slug}`}>다른 {region.name} 가게 보기</a>
      <footer><p>가게의 품질을 평가하거나 보증하지 않습니다. GenRank 순위도 아닙니다.</p></footer>
    </main>
  );
}
