"use client";

import { useEffect, useState } from "react";
import { korean } from "@/lib/check/dates";
import { REGIONS, type Region } from "@/lib/regions";
import type { SnowDay } from "@/lib/weather";

type Forecast = Record<string, SnowDay> | "loading" | "failed";

/** 47개 지역을 지도 모양으로 늘어놓고, 7일 안에 눈이 오는 곳을 하얗게 칠한다. onSelect가 없으면 지역 페이지로 가는 링크가 된다. */
export function RegionMap({ selected, onSelect }: { selected?: string; onSelect?: (region: Region) => void }) {
  const [snow, setSnow] = useState<Forecast>("loading");

  useEffect(() => {
    let alive = true;
    fetch("/weather", { signal: AbortSignal.timeout(10_000) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((s: Record<string, SnowDay>) => alive && setSnow(s))
      .catch(() => alive && setSnow("failed"));
    return () => {
      alive = false;
    };
  }, []);

  const days = typeof snow === "string" ? {} : snow;
  const count = Object.keys(days).length;
  return (
    <>
      <p className="snow-note" role="status">
        {snow === "loading" && "지역별 눈 예보를 받는 중입니다."}
        {snow === "failed" && "눈 예보를 받지 못했습니다. 지역은 그대로 고를 수 있습니다."}
        {typeof snow !== "string" && (count > 0 ? <><i aria-hidden="true" />7일 안에 눈 예보가 있는 곳 <b>{count}곳</b>, 숫자는 눈이 오는 첫날</> : "7일 안에 눈 예보가 있는 곳이 없습니다.")}
      </p>
      <ul className="region-map">
        {REGIONS.map((r) => {
          const day = days[r.slug];
          const label = <>{r.name}{day && <small><span className="sr">, </span>{Number(day.date.slice(8))}일<span className="sr"> 눈 예보</span></small>}</>;
          const props = { className: day ? "snowy" : undefined, title: day ? `${korean(day.date)} 눈 ${day.snow.toFixed(1)}cm` : undefined };
          return (
            <li key={r.slug} style={{ gridColumn: r.col, gridRow: r.row }}>
              {onSelect ? (
                <button type="button" aria-pressed={r.slug === selected} onClick={() => onSelect(r)} {...props}>{label}</button>
              ) : (
                <a href={`/shops/${r.slug}`} aria-current={r.slug === selected ? "page" : undefined} {...props}>{label}</a>
              )}
            </li>
          );
        })}
      </ul>
      <p className="source">날씨: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0), 3시간마다 갱신</p>
    </>
  );
}
