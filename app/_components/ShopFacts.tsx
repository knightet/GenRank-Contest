import { REGIONS } from "@/lib/regions";
import { TIRE_SHOP_PAGE } from "@/lib/genrank/pages";
import { appMentions, nameSpread } from "@/lib/tires/spread";
import { regionShops } from "@/lib/tires/shops";
import { loadShopWeeks, period } from "@/lib/tires/store";
import { Source } from "./Source";

/** 47개 지역의 가게 답변을 모아야 보이는 사실 두 가지 */
export function ShopFacts() {
  const regions = REGIONS.map((r) => ({ ...r, weeks: loadShopWeeks(r.slug) })).filter((r) => r.weeks.length > 0);
  if (regions.length === 0) return null;
  const total = nameSpread(regions.flatMap((r) => regionShops(r.weeks, r.name)));
  const apps = appMentions(regions.flatMap((r) => r.weeks));
  const top = apps[0];
  const source = <Source period={period(regions[0].weeks)} pages={[{ label: "타이어 전문점 카테고리", href: TIRE_SHOP_PAGE }]} />;
  return (
    <div className="pair">
      <section>
        <h2>가게 이름 10개 중 {Math.round((total.single / total.names) * 10)}개는 AI 한 곳만 말했습니다</h2>
        <p className="fact">AI들이 {regions.length}개 지역에서 말한 가게 이름 {total.names.toLocaleString("ko")}개 중 <strong>{total.single.toLocaleString("ko")}개</strong>입니다. AI 하나에게만 묻고 찾아가기 전에 지도부터 보세요.</p>
        <ol className="spread" aria-label="이름을 말한 AI 수별 가게 이름 수">
          {total.byServices.map((n, i) => (
            <li key={i}><span>AI {i + 1}곳</span><i style={{ width: `${(n / Math.max(...total.byServices)) * 100}%` }} /><b>{n.toLocaleString("ko")}</b></li>
          ))}
        </ol>
        {source}
      </section>
      <section>
        <h2>가게를 물었는데 앱을 권한 AI</h2>
        <p className="fact">{top.service}는 답변 {top.total}편 중 <strong>{top.apps}편</strong>에서 가게와 함께 타이어픽, 다나와 같은 앱이나 쇼핑몰 이름을 말했습니다. {apps.at(-1)!.service}는 {apps.at(-1)!.total}편 중 {apps.at(-1)!.apps}편이었습니다.</p>
        <ol className="spread wide-label" aria-label="AI 서비스별, 앱이나 쇼핑몰을 말한 답변 수">
          {apps.map((a) => (
            <li key={a.service}><span>{a.service}</span><i style={{ width: `${(a.apps / a.total) * 100}%` }} /><b>{a.apps}</b></li>
          ))}
        </ol>
        {source}
      </section>
    </div>
  );
}
