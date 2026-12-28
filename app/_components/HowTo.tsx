export function HowTo({ withGauge = false }: { withGauge?: boolean }) {
  return (
    <details className="howto">
      <summary>찍는 법</summary>
      <svg viewBox="0 0 320 150" role="img" aria-label="타이어 세로 홈을 따라 세운 동전을 옆에서 본 그림. 동전 아래쪽이 홈에 잠겨 있다.">
        <circle cx="160" cy="70" r="58" className="fig-coin" />
        <text x="160" y="76" textAnchor="middle" className="fig-coin-text">100</text>
        <path d="M0 108H320V150H0Z" className="fig-tire" />
        <path d="M20 108H300" className="fig-line" />
        <path d="M128 118.4A58 58 0 0 0 192 118.4" className="fig-hidden" />
        <text x="22" y="100" className="fig-label">표면 선</text>
      </svg>
      <ol>
        {withGauge && <li>게이지로 먼저 재고 적어 둡니다. 동전도 같은 자리에 꽂습니다.</li>}
        <li>바퀴를 따라 도는 굵은 홈에 동전을 <b>홈 방향으로</b> 세우고 바닥까지 밀어 넣습니다. 옆면 △ 표시가 가리키는 턱은 피합니다.</li>
        <li>동전을 <b>카메라 쪽 홈 벽에 붙입니다.</b> 벽에서 떨어지면 실제보다 얕게 나올 수 있습니다.</li>
        <li>휴대폰을 <b>타이어 표면 높이로</b> 낮춰 동전을 정면에서, 화면 폭의 절반 넘게 채워 찍습니다. 위에서 내려다보면 얕게 나옵니다.</li>
        <li>어두우면 손전등을 비춰 동전 테두리가 보이게 합니다.</li>
      </ol>
    </details>
  );
}
