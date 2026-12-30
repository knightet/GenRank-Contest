import { REGIONS, type Region } from "@/lib/regions";
import { regionShops, shopChange, type Shop, type ShopChange } from "./shops";
import { loadShopWeeks, period } from "./store";

export type ShopListData = { period: string | null; shops: Shop[]; /** 지난 측정 주와 달라진 이름 */ change: ShopChange | null };

/** 한 지역의 가게 목록과 측정 주. 서버에서만 부른다. */
export function shopList(region: Region): ShopListData {
  const weeks = loadShopWeeks(region.slug);
  return { period: weeks.length > 0 ? period(weeks) : null, shops: regionShops(weeks, region.name), change: shopChange(weeks) };
}

/** names: 이번 측정 주에 나온 이름 수(지역마다 따로 센 합) */
export type ShopChangeTotal = { week: string; regions: number; changed: number; names: number; added: number; gone: number };

/** 지역마다 이번 측정 주에 새로 나온 이름과 빠진 이름의 수. 다시 온 사람에게 첫 화면 맨 위에서 알릴 때 쓴다. */
export function shopShiftByRegion(): Record<string, { added: number; gone: number }> {
  return Object.fromEntries(REGIONS.flatMap(({ slug }) => {
    const c = shopChange(loadShopWeeks(slug));
    return c ? [[slug, { added: c.added.length, gone: c.gone.length }]] : [];
  }));
}

/** 모든 지역에서 이번 측정 주에 새로 나온 이름과 빠진 이름을 센다. */
export function shopChangeTotal(): ShopChangeTotal | null {
  const changes = REGIONS.flatMap(({ slug }) => shopChange(loadShopWeeks(slug)) ?? []);
  if (changes.length === 0) return null;
  const sum = (pick: (c: ShopChange) => number) => changes.reduce((s, c) => s + pick(c), 0);
  return { week: changes[0].week, regions: changes.length, changed: changes.filter((c) => c.added.length + c.gone.length > 0).length, names: sum((c) => c.kept + c.added.length), added: sum((c) => c.added.length), gone: sum((c) => c.gone.length) };
}
