/** 한국타이어가 2020년 9월 25일에 낸 보도자료. 실험 값은 이 자료에 적힌 것만 쓴다. */
const SOURCE = "https://www.hankooktire.com/global/ko/company/media-list/media-detail.171463.html";

/** 얕은 홈이 무엇을 바꾸는지. 자료에 미터 값이 없어 막대는 "약 2배"라는 비율만 그린다. */
export function Braking({ mm }: { mm: number }) {
  return (
    <figure className="braking">
      <figcaption>젖은 길에서 시속 100km로 달리다 급제동할 때 멈추는 거리</figcaption>
      <div><span>새 타이어</span><i /></div>
      <div><span>홈 1.6mm</span><i className="far" /><b>약 2배</b></div>
      <p className="source">
        <a href={SOURCE} target="_blank" rel="noreferrer">한국타이어의 빗길 제동 실험</a> 결과입니다. 같은 자료는 홈 깊이 3mm쯤부터 젖은 길의 제동거리가 급격히 늘어난다고 설명합니다. 내 타이어({mm.toFixed(1)}mm)로 잰 거리는 아닙니다.
      </p>
    </figure>
  );
}
