"use client";

import { EMPTY, FAILED, WAITING } from "@/lib/notices";
import { useEffect, useState } from "react";
import type { Region } from "@/lib/regions";
import type { ShopListData } from "@/lib/tires/list";
import { useSlow } from "./useSlow";
import { RegionChange } from "./RegionChange";
import { ShopFinder } from "./ShopFinder";
import { regionPages, Source } from "./Source";

/** 고른 지역의 가게. 47곳을 한꺼번에 싣지 않고 고른 지역만 받는다. */
export function RegionShops({ region, initial = null }: { region: Region; /** 서버가 미리 읽어 둔 목록 */ initial?: ShopListData | null }) {
  const [list, setList] = useState<ShopListData | null>(initial);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (initial) return;
    let alive = true;
    setFailed(false);
    fetch(`/shops/${region.slug}/list`, { signal: AbortSignal.timeout(10_000) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((l: ShopListData) => alive && setList(l))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [region.slug, round, initial]);

  const slow = useSlow(!list && !failed);

  if (failed) {
    return (
      <div role="status">
        <p>{FAILED.shops(region.name)}</p>
        <button type="button" className="small" onClick={() => setRound(round + 1)}>{FAILED.shopsRetry}</button>
      </div>
    );
  }
  if (!list) return <p role="status">{WAITING.shops(region.name)}{slow && WAITING.shopsSlow}</p>;
  if (!list.period || list.shops.length === 0) return <p className="empty">{EMPTY.noRegionShops(region.name)}</p>;
  return (
    <>
      <p>AI에게 {region.name} 타이어 가게를 물었을 때 이름이 나온 곳입니다. 가기 전에 지도에서 영업시간을 확인하세요.</p>
      <Source period={list.period} pages={regionPages(region)} />
      <RegionChange region={region.name} change={list.change} />
      <ShopFinder shops={list.shops} region={region.slug} limit={6} />
    </>
  );
}
