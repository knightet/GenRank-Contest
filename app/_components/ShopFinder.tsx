"use client";

import { useState } from "react";
import { brandPage } from "@/lib/genrank/pages";
import { kakaoMapUrl, naverMapUrl } from "@/lib/tires/maps";
import { hasPage, type Shop } from "@/lib/tires/shops";
import { nameSpread } from "@/lib/tires/spread";

export function MapLinks({ shop }: { shop: Shop }) {
  return (
    <div className="row">
      <a className="button" href={kakaoMapUrl(shop.mapQuery)} target="_blank" rel="noreferrer" aria-label={`${shop.name} 카카오맵에서 찾기`}>카카오맵</a>
      <a className="button" href={naverMapUrl(shop.mapQuery)} target="_blank" rel="noreferrer" aria-label={`${shop.name} 네이버지도에서 찾기`}>네이버지도</a>
    </div>
  );
}

/** 최근 네 주 중 이름이 나온 주를 칸으로 보여 준다. */
function WeekDots({ weeks }: { weeks: boolean[] }) {
  const named = weeks.filter(Boolean).length;
  return <span className="dots">{weeks.map((on, i) => <i key={i} className={on ? "on" : ""} aria-hidden="true" />)}<span className="sr">{weeks.length}주 중 {named}주</span></span>;
}

type ListProps = { title: string; note: string; shops: Shop[]; region: string; limit: number };

function ShopList({ title, note, shops, region, limit }: ListProps) {
  const [all, setAll] = useState(false);
  if (shops.length === 0) return null;
  const shown = all ? shops : shops.slice(0, limit);
  return (
    <section>
      <h3>{title} <small>{shops.length}곳</small></h3>
      <p className="dim">{note}</p>
      <ul className="shops">
        {shown.map((s) => (
          <li key={s.name}>
            <div>
              <h4>{hasPage(s) ? <a href={`/shops/${region}/${encodeURIComponent(s.brand)}`}>{s.name}</a> : s.name}</h4>
              <p className="dim">
                {s.services.length > 1 ? `AI ${s.services.length}곳` : s.services[0]} · <WeekDots weeks={s.weeks} />
                {s.brand && <> · <a href={brandPage(s.brand)} target="_blank" rel="noreferrer" aria-label={`${s.name} GenRank.com 페이지`}>GenRank</a></>}
              </p>
            </div>
            <MapLinks shop={s} />
          </li>
        ))}
      </ul>
      {shown.length < shops.length && <button type="button" className="wide" onClick={() => setAll(true)}>{shops.length - shown.length}곳 더 보기</button>}
    </section>
  );
}

/** limit: 묶음마다 처음에 보여 줄 가게 수. 결과 화면처럼 다른 내용과 함께 나올 때 짧게 줄인다. */
export function ShopFinder({ shops, region, limit = Infinity }: { shops: Shop[]; region: string; limit?: number }) {
  const [query, setQuery] = useState("");
  const [steady, setSteady] = useState(false);
  const q = query.replace(/\s+/g, "").toLowerCase();
  const spread = nameSpread(shops);
  const found = shops.filter((s) => s.name.replace(/\s+/g, "").toLowerCase().includes(q) && (!steady || s.weeks.every(Boolean)));
  const list = { region, limit: q || steady ? Infinity : limit };
  return (
    <>
      <p>가게 이름 {spread.names}개 중 <b>{spread.single}개는 AI 한 곳만</b> 말했습니다. 측정한 주마다 빠짐없이 나온 이름은 {spread.everyWeek}개입니다.</p>
      <div className="shop-tools">
        <label className="field">
          가게 이름으로 찾기
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="예: 동네나 지점 이름" />
        </label>
        {spread.everyWeek > 0 && <button type="button" aria-pressed={steady} onClick={() => setSteady(!steady)}>매주 나온 가게만</button>}
      </div>
      {found.length === 0 && <p className="empty">{query ? `“${query}” 검색 결과가 없습니다. 가까운 동네 이름으로 바꿔 보세요.` : "조건에 맞는 가게가 없습니다."}</p>}
      <ShopList {...list} title="AI 두 곳 이상이 말한 가게" note="이름순입니다. GenRank 순위가 아닙니다. 노란 칸은 이름이 나온 주입니다." shops={found.filter((s) => s.services.length > 1)} />
      <ShopList {...list} title="AI 한 곳만 말한 가게" note="이름순입니다. 가게가 지금도 있는지 지도에서 먼저 확인하세요." shops={found.filter((s) => s.services.length === 1)} />
    </>
  );
}
