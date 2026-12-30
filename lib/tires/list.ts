import type { Region } from "@/lib/regions";
import { regionShops, type Shop } from "./shops";
import { loadShopWeeks, period } from "./store";

export type ShopListData = { period: string | null; shops: Shop[] };

/** 한 지역의 가게 목록과 측정 주. 서버에서만 부른다. */
export function shopList(region: Region): ShopListData {
  const weeks = loadShopWeeks(region.slug);
  return { period: weeks.length > 0 ? period(weeks) : null, shops: regionShops(weeks, region.name) };
}
