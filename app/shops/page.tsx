import type { Metadata } from "next";
import { ColdMap } from "../_components/ColdMap";
import { RegionMap } from "../_components/RegionMap";
import { ShopFacts } from "../_components/ShopFacts";
import { snowByRegion } from "@/lib/forecast";
import { REGIONS } from "@/lib/regions";
import { weeksNow } from "@/lib/genrank/live";

export const metadata: Metadata = {
  title: `AI가 말한 타이어 가게, 전국 ${REGIONS.length}개 지역`,
  description: `서울, 부산, 대전 등 ${REGIONS.length}개 지역에서 AI들이 이름을 부른 타이어 가게와 지도 링크, 7일 눈 예보, 기온이 7도 밑으로 내려간 날을 봅니다.`,
  alternates: { canonical: "/shops" },
};

/** 눈 예보를 3시간마다 새로 그린다. */
export const revalidate = 10800;

export default async function ShopsPage() {
  return (
    <main>
      <div className="pair">
      <header>
      <h1>어느 지역에서<br />타이어를 바꾸나요?</h1>
      <p>지역을 누르면 AI들이 이름을 부른 타이어 가게와 7일 예보가 나옵니다.</p>
      <p className="dim">GenRank.com이 매주 타이어 가게를 묻는 {REGIONS.length}개 지역입니다. 우리 동네가 없으면 가까운 곳을 고르세요.</p>
      </header>
      <div><RegionMap initial={await snowByRegion()} /></div>
      </div>
      <ColdMap weeks={(await weeksNow()).weeks} />
      <ShopFacts />
      <footer><p>가게의 품질을 평가하거나 보증하지 않습니다. AI 답변에 이름이 나왔다는 사실만 보여 줍니다.</p></footer>
    </main>
  );
}
