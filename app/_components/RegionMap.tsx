import { REGIONS, type Region } from "@/lib/regions";

/** 지역을 지도 모양으로 늘어놓는다. onSelect가 없으면 지역 페이지로 가는 링크가 된다. */
export function RegionMap({ selected, onSelect }: { selected?: string; onSelect?: (region: Region) => void }) {
  return (
    <ul className="region-map">
      {REGIONS.map((r) => (
        <li key={r.slug} style={{ gridColumn: r.col, gridRow: r.row }}>
          {onSelect ? (
            <button type="button" aria-pressed={r.slug === selected} onClick={() => onSelect(r)}>{r.name}</button>
          ) : (
            <a href={`/shops/${r.slug}`} aria-current={r.slug === selected ? "page" : undefined}>{r.name}</a>
          )}
        </li>
      ))}
    </ul>
  );
}
