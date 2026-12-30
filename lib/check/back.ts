export type RegionShift = { added: number; gone: number };
export type Back = {
  /** 지난 방문 뒤에 들어온 측정 주의 수 */
  weeks: number;
  /** 고른 지역의 이름과, 이번 측정 주에 그 지역에서 새로 나오고 빠진 가게 이름의 수 */
  region?: string;
  shops?: RegionShift | null;
};

/** 다시 온 사람에게 맨 위에서 건네는 내 지역 소식. 새 측정 주가 들어왔다는 말은 바로 위 줄(SinceVisit)이 하므로 여기서는 되풀이하지 않는다.
    지난 방문 뒤 새 측정 주가 없거나, 지역을 고르지 않았거나, 그 지역에서 바뀐 이름이 없으면 말하지 않는다. */
export function backLine({ weeks, region, shops }: Back): string | null {
  if (weeks <= 0 || !region || !shops || shops.added + shops.gone === 0) return null;
  const change = shops.added > 0 && shops.gone > 0 ? `${shops.added}곳이 새로 나오고 ${shops.gone}곳이 빠졌습니다` : shops.added > 0 ? `${shops.added}곳이 새로 나왔습니다` : `${shops.gone}곳이 빠졌습니다`;
  return `이번 주에 ${region}에서는 AI가 부른 가게 이름 ${change}.`;
}
