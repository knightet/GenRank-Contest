// 빈 결과, 느린 응답, 받지 못한 때 화면에 보여 주는 말을 한곳에 모은다.
// 줄마다 어느 화면이 쓰는지 적는다. README의 "안 될 때" 표와 같은 순서다.

/** 받는 중이 이만큼 넘으면 늦어진다고 알린다(app/_components/useSlow.ts). */
export const SLOW_AFTER_MS = 3000;

/** 빈 결과: 받았지만 보여 줄 것이 없을 때 */
export const EMPTY = {
  /** 수집한 측정 주가 하나도 없을 때 (Source.tsx의 NoData, 모든 데이터 화면) */
  noData: "아직 GenRank 데이터를 받지 않았습니다. 받은 뒤 이 화면에 표시합니다.",
  /** 답변에 교체 기준이 없을 때 (AiCriteria.tsx) */
  noCriteria: "이 기간의 답변에는 교체 기준이 없었습니다.",
  /** 지역 화면에서 답변에 가게 이름이 없을 때 (app/shops/[region]) */
  noShopNames: "이 기간의 답변에는 가게 이름이 없었습니다.",
  /** 결과 화면에서 고른 지역에 가게 이름이 없을 때 (RegionShops.tsx) */
  noRegionShops: (region: string) => `최근 4주 답변에 ${region} 가게 이름이 없었습니다. 가까운 다른 지역을 골라 보세요.`,
  /** 가게 검색 결과가 없을 때 (ShopFinder.tsx) */
  noSearch: (query: string) => (query ? `“${query}” 검색 결과가 없습니다. 가까운 동네 이름으로 바꿔 보세요.` : "조건에 맞는 가게가 없습니다."),
  /** 7일 안에 눈 예보가 한 곳도 없을 때 (SnowSoon.tsx) */
  noSnow: "7일 안에 눈 예보가 있는 지역이 없습니다. 눈 오기 전에 미리 재 두세요.",
};

/** 느린 응답: 받는 중과, 3초가 넘었을 때 덧붙이는 말 */
export const WAITING = {
  forecast: (region: string) => `${region} 눈 예보를 받는 중입니다.`,
  forecastSlow: " 평소보다 늦어지고 있습니다. 타이어 재기는 기다리지 않고 쓸 수 있습니다.",
  shops: (region: string) => `${region} 가게를 불러오는 중입니다.`,
  shopsSlow: " 평소보다 늦어지고 있습니다.",
  snowMap: "지역별 눈 예보를 받는 중입니다.",
  photo: "사진을 여는 중입니다. 큰 사진은 몇 초 걸립니다.",
  page: "화면을 불러오는 중입니다. 오래 걸리면 인터넷 연결을 확인하세요.",
};

/** 오류: 받지 못했을 때. 다시 받기 버튼이 함께 나온다. */
export const FAILED = {
  /** 지난 수집이 실패했을 때, 모든 화면 위 (DataNotice.tsx). 이유는 scripts/collect.ts가 data/status.json에 적는다. */
  collect: (date: string, reason: string) => `${date}에 GenRank 데이터를 받지 못했습니다(${reason}). `,
  /** 새 측정 주가 늦을 때, 모든 화면 위 (DataNotice.tsx) */
  lateWeek: (week: string) => `${week} 주의 GenRank 데이터를 아직 받지 못했습니다. `,
  /** 위 두 경우에 덧붙이는 말 */
  stillWorks: (latest: string) => `지금은 ${latest} 주까지 보여 줍니다. 타이어 재기는 그대로 쓸 수 있습니다.`,
  forecast: (region: string) => `${region} 예보를 받지 못했습니다. 타이어 재기는 그대로 쓸 수 있습니다.`,
  forecastRetry: "예보 다시 받기",
  shops: (region: string) => `${region} 가게 목록을 받지 못했습니다. 인터넷 연결을 확인하세요.`,
  shopsRetry: "다시 받기",
  snowMap: "눈 예보를 받지 못했습니다. 지역은 그대로 고를 수 있습니다.",
  /** 날씨 API가 답하지 않을 때 서버가 돌려주는 말 (app/weather/route.ts) */
  forecastApi: "예보를 받지 못했습니다.",
  location: "위치를 받지 못했습니다. 지역을 눌러 주세요.",
  noLocation: "이 브라우저에서는 위치를 쓸 수 없습니다. 지역을 눌러 주세요.",
  farLocation: "가까운 지역이 없습니다. 지역을 눌러 주세요.",
  photo: "이 사진을 열 수 없습니다. JPG나 PNG 사진으로 다시 올려 주세요.",
  save: "이 브라우저에 기록을 저장하지 못했습니다. 화면을 닫으면 값이 사라집니다.",
  page: "화면을 열지 못했습니다",
  /** 화면을 그릴 때 GenRank API가 답하지 않았을 때 (ThisWeek.tsx). 저장해 둔 주로 그린다(lib/genrank/live.ts). */
  liveApi: (latest: string) => `지금은 GenRank.com API가 답하지 않아, 저장해 둔 ${latest} 주까지 보여 줍니다.`,
  /** 인터넷이 끊겼을 때, 모든 화면 위 (Offline.tsx). 화면은 public/sw.js가 담아 둔 것으로 연다. */
  offline: "인터넷이 끊겼습니다. 타이어 재기와 지난 기록은 그대로 쓸 수 있습니다. 눈 예보는 마지막으로 연결됐을 때의 것이고, 가게 목록과 함께 연결되면 다시 받습니다.",
};
