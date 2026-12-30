"use client";

import { useState } from "react";
import { brandPage } from "@/lib/genrank/pages";
import { kakaoMapUrl, naverMapUrl } from "@/lib/tires/maps";
import { hasPage, type Shop } from "@/lib/tires/shops";

export function MapLinks({ shop }: { shop: Shop }) {
  return (
    <div className="row">
      <a className="button" href={kakaoMapUrl(shop.mapQuery)} target="_blank" rel="noreferrer" aria-label={`${shop.name} 카카오맵에서 찾기`}>카카오맵</a>
      <a className="button" href={naverMapUrl(shop.mapQuery)} target="_blank" rel="noreferrer" aria-label={`${shop.name} 네이버지도에서 찾기`}>네이버지도</a>
    </div>
  );
}

function ShopList({ title, note, shops, region }: { title: string; note: string; shops: Shop[]; region: string }) {
  if (shops.length === 0) return null;
  return (
    <section>
      <h3>{title} <small>{shops.length}곳</small></h3>
      <p className="dim">{note}</p>
      <ul className="shops">
        {shops.map((s) => (
          <li key={s.name}>
            <h4>{hasPage(s) ? <a href={`/shops/${region}/${encodeURIComponent(s.brand)}`}>{s.name}</a> : s.name}</h4>
            <p className="dim">{s.services.join(", ")} · 답변 {s.answers}편{s.brand && <> · <a href={brandPage(s.brand)} target="_blank" rel="noreferrer" aria-label={`${s.name} GenRank.com 페이지`}>GenRank.com</a></>}</p>
            <MapLinks shop={s} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ShopFinder({ shops, region }: { shops: Shop[]; region: string }) {
  const [query, setQuery] = useState("");
  const q = query.replace(/\s+/g, "").toLowerCase();
  const found = shops.filter((s) => s.name.replace(/\s+/g, "").toLowerCase().includes(q));
  return (
    <>
      <label className="field">
        가게 이름으로 찾기
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="예: 동네나 지점 이름" />
      </label>
      {found.length === 0 && <p className="empty">“{query}” 검색 결과가 없습니다. 가까운 동네 이름으로 바꿔 보세요.</p>}
      <ShopList title="AI 두 곳 이상이 말한 가게" note="이름순입니다. GenRank 순위가 아닙니다." shops={found.filter((s) => s.services.length > 1)} region={region} />
      <ShopList title="AI 한 곳만 말한 가게" note="이름순입니다. 가게가 지금도 있는지 지도에서 먼저 확인하세요." shops={found.filter((s) => s.services.length === 1)} region={region} />
    </>
  );
}
