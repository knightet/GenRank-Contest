export function Source({ period, href, label }: { period: string; href: string; label: string }) {
  return (
    <p className="source">
      {period} · 출처: <a href={href} target="_blank" rel="noreferrer">GenRank.com {label}</a>
    </p>
  );
}

export function NoData() {
  return (
    <p className="empty">
      아직 GenRank 데이터를 받지 않았습니다. 받은 뒤 이 화면에 표시합니다.
    </p>
  );
}
