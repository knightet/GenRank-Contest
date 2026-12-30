"use client";

import { korean, today } from "@/lib/check/dates";
import { EMPTY } from "@/lib/notices";
import { regionOf } from "@/lib/regions";
import { earliest, type SnowByRegion } from "@/lib/weather";
import { useEffect, useState } from "react";
import { useSnow } from "./useSnow";

/** 첫 화면에서 오늘 재야 할 까닭을 한 줄로 알린다. 예보를 못 받으면 아무것도 보이지 않는다. */
export function SnowSoon({ initial }: { initial: SnowByRegion | null }) {
  const snow = useSnow(initial);
  const [now, setNow] = useState("");
  useEffect(() => setNow(today()), []);
  if (typeof snow === "string") return null;
  const first = earliest(snow);
  return (
    <p className="snow-soon">
      {first ? (
        <>
          <b>{first.date === now ? "오늘" : korean(first.date)}</b> {first.slugs.slice(0, 2).map((s) => regionOf(s)?.name).join(", ")}{first.slugs.length > 2 && ` 등 ${first.slugs.length}곳`}에 눈 예보가 있습니다. {first.date === now ? "운전하기 전에 재 보세요." : "그 전에 재 두세요."}
        </>
      ) : EMPTY.noSnow}{" "}
      <a href="#region">내 지역 예보 보기</a>
    </p>
  );
}
