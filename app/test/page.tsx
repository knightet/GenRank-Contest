import type { Metadata } from "next";
import { HowTo } from "../_components/HowTo";
import { TestBench } from "../_components/TestBench";

export const metadata: Metadata = {
  title: "측정 시험 도구",
  description: "카드 두 장으로 잰 홈 깊이를 실제 깊이와 비교해 적습니다.",
  alternates: { canonical: "/test" },
};

export default function TestPage() {
  return (
    <main>
      <header>
        <h1>측정 시험 도구</h1>
        <p>카드 두 장으로 홈 깊이를 재고, 실제 깊이와 얼마나 다른지 적습니다.</p>
      </header>

      <HowTo withTest />

      <TestBench />

      <footer>
        <p>참고용 측정입니다. 3mm 근처라면 정비소에서 게이지로 확인하세요.</p>
        <p>사진은 이 휴대폰 안에서만 계산하고, 보내거나 저장하지 않습니다. 시험 기록은 이 브라우저에만 남습니다.</p>
      </footer>
    </main>
  );
}
