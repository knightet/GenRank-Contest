"use client";

import { today } from "@/lib/check/dates";
import { useEffect, useState } from "react";

const VISIT_KEY = "tire-visit-v1";
const BASE_KEY = "tire-visit-base-v1";
export type Visit = { date: string; week: string };

const parse = (text: string | null): Visit | null => {
  try {
    const v = JSON.parse(text ?? "null") as Visit | null;
    return v && typeof v.date === "string" && typeof v.week === "string" ? v : null;
  } catch {
    return null;
  }
};

/** 오늘보다 앞선 지난 방문. 처음 왔거나 오늘 이미 왔으면 null. 지난 방문은 이 브라우저에만 적는다. */
export function useLastVisit(latestWeek: string | undefined): Visit | null {
  const [last, setLast] = useState<Visit | null>(null);
  useEffect(() => {
    if (!latestWeek) return;
    try {
      // 이번에 연 동안은 화면을 다시 불러도 같은 말이 보이도록, 들어올 때의 지난 방문을 따로 적어 둔다.
      const base = sessionStorage.getItem(BASE_KEY) ?? localStorage.getItem(VISIT_KEY) ?? "";
      sessionStorage.setItem(BASE_KEY, base);
      localStorage.setItem(VISIT_KEY, JSON.stringify({ date: today(), week: latestWeek } satisfies Visit));
      const visit = parse(base);
      setLast(visit && visit.date !== today() ? visit : null);
    } catch {
      // 저장소를 막아 둔 브라우저에서는 알리지 않는다.
    }
  }, [latestWeek]);
  return last;
}
