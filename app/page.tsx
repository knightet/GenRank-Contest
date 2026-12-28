import { HowTo } from "./_components/HowTo";
import { TestBench } from "./_components/TestBench";

export default function Page() {
  return (
    <main>
      <header>
        <p className="tag">주차장 시험 도구</p>
        <h1>동전 하나, 겨울 타이어</h1>
        <p>홈에 꽂은 100원 동전을 찍어 깊이를 재고, 게이지 값과 얼마나 다른지 적습니다.</p>
      </header>

      <HowTo withGauge />

      <TestBench />

      <footer>
        <p>참고용 측정입니다. 3mm 근처라면 정비소에서 게이지로 확인하세요.</p>
        <p>사진은 이 휴대폰 안에서만 계산하고, 보내거나 저장하지 않습니다. 시험 기록은 이 브라우저에만 남습니다.</p>
      </footer>
    </main>
  );
}
