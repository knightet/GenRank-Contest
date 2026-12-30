export function HowTo({ withTest = false }: { withTest?: boolean }) {
  return (
    <details className="howto" open={withTest}>
      <summary>카드 꽂는 법 보기</summary>
      <svg viewBox="0 0 320 170" role="img" aria-label="첫째 카드는 홈 바닥에, 둘째 카드는 타이어 표면에 닿아 있다. 두 카드의 끝이 어긋난 길이가 홈 깊이다.">
        <path d="M0 112H320V170H0Z" className="fig-tire" />
        <rect x="92" y="28" width="106" height="112" rx="6" className="fig-first" />
        <rect x="104" y="0" width="106" height="112" rx="6" className="fig-second" />
        <text x="157" y="60" textAnchor="middle" className="fig-card-text">둘째 카드</text>
        <text x="145" y="131" textAnchor="middle" className="fig-card-text">첫째 카드</text>
        <path d="M216 112H262M216 140H262M250 112V140" className="fig-line" />
        <text x="266" y="131" className="fig-label">깊이</text>
        <text x="8" y="104" className="fig-label">표면</text>
      </svg>
      <ol>
        <li>크기가 같은 카드 두 장을 준비합니다. <b>번호와 이름이 없는 카드</b>가 좋고, 튀어나온 글자가 없어야 합니다.</li>
        <li>시동을 끄고, 바퀴를 따라 도는 굵은 홈에 <b>첫째 카드</b>를 짧은 쪽부터 바닥까지 꽂습니다. 옆면 △ 표시가 가리키는 턱은 피합니다.</li>
        <li><b>둘째 카드</b>를 첫째 카드에 붙여 내리다가 타이어 표면에 닿으면 멈춥니다. 두 카드의 옆면을 나란히 맞춥니다.</li>
        <li>두 장을 가운데에서 꽉 잡고 그대로 빼냅니다. <b>밀렸다면 다시 꽂습니다.</b></li>
        <li>밝은 곳에서, 카드 <b>바로 위에서</b> 찍습니다. 앞 카드의 네 모서리와 어긋난 끝이 손에 가리지 않게 합니다.</li>
        {withTest && <li><b>집에서 시험할 때:</b> 책상에 카드를 몇 장 쌓고, 첫째 카드는 책상에, 둘째 카드는 쌓은 카드 위에 닿게 세워 함께 잡습니다.</li>}
      </ol>
    </details>
  );
}
