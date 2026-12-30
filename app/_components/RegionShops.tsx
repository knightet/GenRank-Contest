"use client";

import { useEffect, useState } from "react";
import type { Region } from "@/lib/regions";
import type { ShopListData } from "@/lib/tires/list";
import { useSlow } from "./useSlow";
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
        <p>{region.name} 가게 목록을 받지 못했습니다. 인터넷 연결을 확인하세요.</p>
        <button type="button" className="small" onClick={() => setRound(round + 1)}>다시 받기</button>
      </div>
    );
  }
  if (!list) return <p role="status">{region.name} 가게를 불러오는 중입니다.{slow && " 평소보다 늦어지고 있습니다."}</p>;
  if (!list.period || list.shops.length === 0) return <p className="empty">최근 4주 답변에 {region.name} 가게 이름이 없었습니다. 가까운 다른 지역을 골라 보세요.</p>;
  return (
    <>
      <p>AI에게 {region.name} 타이어 가게를 물었을 때 이름이 나온 곳입니다. 가기 전에 지도에서 영업시간을 확인하세요.</p>
      <Source period={list.period} pages={regionPages(region)} />
      <ShopFinder shops={list.shops} region={region.slug} limit={6} />
    </>
  );
}
