"use client";

import { useEffect, useState } from "react";
import { today } from "@/lib/check/dates";
import { upcoming, type SnowByRegion } from "@/lib/weather";

export type Snow = SnowByRegion | "loading" | "failed";

let request: Promise<SnowByRegion> | null = null;

/** 한 화면에서 여러 곳이 써도 한 번만 받는다. 실패하면 다음에 다시 받는다. */
function load(): Promise<SnowByRegion> {
  request ??= fetch("/weather", { signal: AbortSignal.timeout(10_000) })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      request = null;
      throw e;
    });
  return request;
}

/** 서버가 그려 둔 예보로 시작해 새 예보로 바꾼다. 새로 받지 못하면 그려 둔 것에서 지난 날만 뺀다. */
export function useSnow(initial: SnowByRegion | null): Snow {
  const [snow, setSnow] = useState<Snow>(initial ?? "loading");
  useEffect(() => {
    let alive = true;
    load()
      .then((s) => alive && setSnow(s))
      .catch(() => alive && setSnow(initial ? upcoming(initial, today()) : "failed"));
    return () => {
      alive = false;
    };
  }, [initial]);
  return snow;
}
