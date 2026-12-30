"use client";

import { useState } from "react";
import { nearestRegion, type Region } from "@/lib/regions";
import type { SnowByRegion } from "@/lib/weather";
import { RegionMap } from "./RegionMap";

/** 운전하는 지역을 고른다. 현재 위치는 기기 안에서만 쓰고 보내지 않는다. */
export function RegionPicker({ snow, selected, onSelect }: { snow: SnowByRegion | null; selected?: string; onSelect: (region: Region) => void }) {
  const [message, setMessage] = useState("");

  function locate() {
    if (!navigator.geolocation) return setMessage("이 브라우저에서는 위치를 쓸 수 없습니다. 지역을 눌러 주세요.");
    setMessage("위치를 찾는 중입니다.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const region = nearestRegion(coords.latitude, coords.longitude);
        if (region) onSelect(region);
        else setMessage("가까운 지역이 없습니다. 지역을 눌러 주세요.");
      },
      () => setMessage("위치를 받지 못했습니다. 지역을 눌러 주세요."),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }

  return (
    <section className="region-picker">
      <h2>운전하는 지역을 누르세요</h2>
      <p>그 지역의 7일 예보와 타이어 가게를 보여 드립니다.</p>
      <button type="button" className="small" onClick={locate}>현재 위치로 고르기</button>
      {message && <p role="status">{message}</p>}
      <RegionMap initial={snow} selected={selected} onSelect={onSelect} />
      <p className="dim">우리 동네가 없으면 가까운 곳을 고르세요. 위치는 이 휴대폰 안에서만 씁니다.</p>
    </section>
  );
}
