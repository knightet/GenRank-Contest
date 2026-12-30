/** GenRank가 타이어 가게 질문을 측정하는 한국 지역. col, row는 지도 모양으로 늘어놓은 칸(7열)이다. */
export type Region = { slug: string; name: string; col: number; row: number; lat: number; lon: number };

const region = (slug: string, name: string, col: number, row: number, lat: number, lon: number): Region => ({ slug, name, col, row, lat, lon });

export const REGIONS: Region[] = [
  region("gg-paju", "파주", 2, 1, 37.76, 126.78),
  region("gg-uijeongbu", "의정부", 3, 1, 37.738, 127.034),
  region("chuncheon", "춘천", 5, 1, 37.881, 127.73),
  region("gg-gimpo", "김포", 1, 2, 37.615, 126.716),
  region("gg-ilsan", "고양", 2, 2, 37.658, 126.832),
  region("gg-guri", "구리", 3, 2, 37.594, 127.13),
  region("gg-namyangju", "남양주", 4, 2, 37.636, 127.216),
  region("gangneung", "강릉", 7, 2, 37.752, 128.876),
  region("incheon", "인천", 1, 3, 37.456, 126.705),
  region("incheon-bupyeong", "부평", 2, 3, 37.507, 126.722),
  region("seoul-yeongdeungpo", "영등포", 3, 3, 37.526, 126.896),
  region("seoul-songpa", "송파", 4, 3, 37.515, 127.106),
  region("gg-hanam", "하남", 5, 3, 37.539, 127.215),
  region("incheon-songdo", "송도", 1, 4, 37.41, 126.678),
  region("gg-bucheon", "부천", 2, 4, 37.503, 126.766),
  region("gg-gwangmyeong", "광명", 3, 4, 37.479, 126.865),
  region("seoul-gangnam", "강남", 4, 4, 37.517, 127.047),
  region("gg-bundang", "분당", 5, 4, 37.383, 127.119),
  region("wonju", "원주", 6, 4, 37.342, 127.92),
  region("gg-siheung", "시흥", 2, 5, 37.38, 126.803),
  region("gg-ansan", "안산", 3, 5, 37.322, 126.831),
  region("gg-suwon", "수원", 4, 5, 37.263, 127.029),
  region("gg-yongin", "용인", 5, 5, 37.241, 127.178),
  region("gg-dongtan", "화성", 3, 6, 37.2, 127.07),
  region("gg-pyeongtaek", "평택", 4, 6, 36.992, 127.113),
  region("asan", "아산", 2, 7, 36.79, 127.002),
  region("cheonan", "천안", 3, 7, 36.815, 127.114),
  region("cheongju", "청주", 4, 7, 36.642, 127.489),
  region("sejong", "세종", 3, 8, 36.48, 127.289),
  region("gumi", "구미", 5, 8, 36.12, 128.344),
  region("pohang", "포항", 7, 8, 36.019, 129.343),
  region("iksan", "익산", 2, 9, 35.948, 126.958),
  region("daejeon", "대전", 3, 9, 36.35, 127.385),
  region("daegu", "대구", 5, 9, 35.871, 128.601),
  region("ulsan", "울산", 7, 9, 35.539, 129.311),
  region("jeonju", "전주", 2, 10, 35.824, 127.148),
  region("jinju", "진주", 4, 10, 35.18, 128.108),
  region("changwon", "창원", 5, 10, 35.228, 128.681),
  region("gimhae", "김해", 6, 10, 35.229, 128.889),
  region("yangsan", "양산", 7, 10, 35.335, 129.037),
  region("mokpo", "목포", 1, 11, 34.812, 126.392),
  region("gwangju", "광주", 2, 11, 35.16, 126.851),
  region("suncheon", "순천", 3, 11, 34.951, 127.487),
  region("yeosu", "여수", 4, 11, 34.76, 127.662),
  region("busan", "부산", 6, 11, 35.18, 129.075),
  region("busan-haeundae", "해운대", 7, 11, 35.163, 129.164),
  region("jeju", "제주", 2, 12, 33.499, 126.531),
];

export const regionOf = (slug: string | null) => REGIONS.find((r) => r.slug === slug) ?? null;

/** 지역 타이어 질문의 GenRank slug */
export const regionQuestion = (slug: string) => `services-auto-tires--${slug}`;

/** 위도와 경도로 가장 가까운 지역을 고른다. 한국 밖이거나 100km 넘게 떨어졌으면 null. */
export function nearestRegion(lat: number, lon: number): Region | null {
  const km = (r: Region) => Math.hypot((r.lat - lat) * 111, (r.lon - lon) * 111 * Math.cos((lat * Math.PI) / 180));
  const best = REGIONS.reduce((a, b) => (km(b) < km(a) ? b : a));
  return km(best) <= 100 ? best : null;
}

/** 지역 여럿을 문장에 넣을 때. 셋부터는 두 곳만 적고 "등 N곳"으로 줄인다. */
export function regionNames(slugs: string[]): string {
  const name = (slug: string) => REGIONS.find((r) => r.slug === slug)?.name ?? slug;
  return slugs.length > 2 ? `${slugs.slice(0, 2).map(name).join(", ")} 등 ${slugs.length}곳` : slugs.map(name).join(", ");
}
