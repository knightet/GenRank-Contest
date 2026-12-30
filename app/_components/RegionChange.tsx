import { korean } from "@/lib/check/dates";
import type { ShopChange } from "@/lib/tires/shops";
import { nextCollect } from "@/lib/tires/weekly";

/** 이름 몇 개만 보이고 나머지는 수로 적는다. */
const some = (names: string[], limit = 3) => (names.length > limit ? `${names.slice(0, limit).join(", ")} 외 ${names.length - limit}곳` : names.join(", "));

/** 한 지역의 가게 이름이 지난 측정 주와 무엇이 달라졌는지. 매주 바뀌므로 다시 볼 까닭이 된다. */
export function RegionChange({ region, change }: { region: string; change: ShopChange | null }) {
  if (!change) return null;
  const { added, gone, kept } = change;
  return (
    <div className="region-change">
      <h3>{korean(change.week)} 주에 달라진 {region} 가게</h3>
      {added.length + gone.length === 0 ? (
        <p>AI 답변에 나온 가게 이름 {kept}곳이 {korean(change.before)} 주와 같습니다.</p>
      ) : (
        <ul>
          <li>새로 이름이 나온 곳 <b>{added.length}곳</b>{added.length > 0 && `: ${some(added)}`}</li>
          <li>{korean(change.before)} 주에 나왔다가 빠진 곳 <b>{gone.length}곳</b>{gone.length > 0 && `: ${some(gone)}`}</li>
          <li>두 주 모두 나온 곳 {kept}곳</li>
        </ul>
      )}
      <p className="dim">AI 답변은 주마다 달라집니다. 다음 측정 주는 {korean(nextCollect(change.week))} 월요일에 받습니다.</p>
    </div>
  );
}
