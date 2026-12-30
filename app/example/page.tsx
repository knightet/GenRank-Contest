import type { Metadata } from "next";
import { CheckFlow } from "../_components/CheckFlow";
import { Finding } from "../_components/Finding";
import { ShopSection } from "../_components/ShopSection";
import { ALL_PAGES, Source } from "../_components/Source";
import { WHEELS } from "@/lib/check/history";
import { replacementCriteria } from "@/lib/tires/criteria";
import { loadWeeks, period } from "@/lib/tires/store";

export const metadata: Metadata = {
  title: "네 바퀴 측정 결과 예시",
  description: "뒤 왼쪽 바퀴가 2.6mm로 나온 예시로, 교체 안내와 AI 기준 비교, 대전 가게, 다음 점검일을 미리 봅니다.",
  alternates: { canonical: "/example" },
};

/** 결과 화면을 미리 보는 값. 실제로 잰 값이 아니다. */
const EXAMPLE = [
  { date: "2026-08-30", mm: [5.1, 4.8, 3.6, 3.9] },
  { date: "2026-12-27", mm: [4.6, 4.4, 2.6, 3.1] },
];

export default function ExamplePage() {
  const weeks = loadWeeks();
  const source = weeks.length > 0 && <Source period={period(weeks)} pages={ALL_PAGES} />;
  return (
    <main>
      <h1>재고 나면<br />이렇게 나옵니다</h1>
      <CheckFlow
        example={EXAMPLE.flatMap(({ date, mm }) => WHEELS.map((wheel, i) => ({ wheel, mm: mm[i], date })))}
        criteria={replacementCriteria(weeks)}
        source={source}
        finding={<Finding weeks={weeks} source={source} />}
        shops={<ShopSection weeks={weeks} />}
      />
    </main>
  );
}
