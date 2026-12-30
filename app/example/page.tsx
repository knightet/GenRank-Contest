import type { Metadata } from "next";
import { CheckFlow } from "../_components/CheckFlow";
import { Finding } from "../_components/Finding";
import { WINTER_PAGES, Source } from "../_components/Source";
import { WHEELS } from "@/lib/check/history";
import { snowByRegion } from "@/lib/forecast";
import { regionOf } from "@/lib/regions";
import { replacementCriteria } from "@/lib/tires/criteria";
import { shopList } from "@/lib/tires/list";
import { weeksNow } from "@/lib/genrank/live";
import { period } from "@/lib/tires/store";

export const metadata: Metadata = {
  title: "네 바퀴 측정 결과 예시",
  description: "뒤 왼쪽 바퀴가 2.6mm로 나온 예시로, 교체 안내와 바퀴별 추이, AI 기준 비교, 지역 가게, 다음 점검일을 미리 봅니다.",
  alternates: { canonical: "/example" },
};

/** 결과 화면을 미리 보는 값. 실제로 잰 값이 아니다. */
const EXAMPLE = [
  { date: "2026-02-28", mm: [5.9, 5.5, 5.2, 5.0] },
  { date: "2026-05-30", mm: [5.5, 5.2, 4.4, 4.5] },
  { date: "2026-08-30", mm: [5.1, 4.8, 3.6, 3.9] },
  { date: "2026-12-27", mm: [4.6, 4.4, 2.6, 3.1] },
];

/** 처음에 보여 줄 지역. 고른 지역이 있으면 그 지역을 쓴다. */
const REGION = "jeonju";

/** 눈 예보를 3시간마다 새로 그린다. */
export const revalidate = 10800;

export default async function ExamplePage() {
  const { weeks } = await weeksNow();
  const source = weeks.length > 0 && <Source period={period(weeks)} pages={WINTER_PAGES} />;
  return (
    <main>
      <CheckFlow
        intro={<h1>재고 나면<br />이렇게 나옵니다</h1>}
        example={EXAMPLE.flatMap(({ date, mm }) => WHEELS.map((wheel, i) => ({ wheel, mm: mm[i], date })))}
        exampleRegion={{ slug: REGION, shops: shopList(regionOf(REGION)!) }}
        snow={await snowByRegion()}
        criteria={replacementCriteria(weeks)}
        source={source}
        finding={<Finding weeks={weeks} source={source} />}
      />
    </main>
  );
}
