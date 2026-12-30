const BASE = "https://www.genrank.com/ko-kr";

/** 화면의 숫자가 나온 GenRank.com 페이지 */
export const questionPage = (slug: string) => `${BASE}/q/${encodeURIComponent(slug)}`;
export const brandPage = (slug: string) => `${BASE}/e/${encodeURIComponent(slug)}`;
export const TIRE_CATEGORY_PAGE = `${BASE}/c/products-vehicles-tires`;
export const TIRE_SHOP_PAGE = `${BASE}/c/services-auto-tires`;
export const regionCategoryPage = (region: string) => `${BASE}/c/services-auto-tires/r/${region}`;
