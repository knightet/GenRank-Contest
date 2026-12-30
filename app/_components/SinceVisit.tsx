"use client";

import { korean, today } from "@/lib/check/dates";
import { newWeeksSince } from "@/lib/tires/weekly";
import { useEffect, useState } from "react";

const VISIT_KEY = "tire-visit-v1";
const BASE_KEY = "tire-visit-base-v1";
type Visit = { date: string; week: string };

const parse = (text: string | null): Visit | null => {
  try {
    const v = JSON.parse(text ?? "null") as Visit | null;
    return v && typeof v.date === "string" && typeof v.week === "string" ? v : null;
  } catch {
    return null;
  }
};

/** 다시 온 사람에게 지난 방문 뒤 새 측정 주가 들어왔는지 알린다. 지난 방문은 이 브라우저에만 적는다. */
export function SinceVisit({ weeks }: { weeks: string[] }) {
  const [last, setLast] = useState<Visit | null>(null);
  useEffect(() => {
    try {
      // 이번에 연 동안은 화면을 다시 불러도 같은 말이 보이도록, 들어올 때의 지난 방문을 따로 적어 둔다.
      const base = sessionStorage.getItem(BASE_KEY) ?? localStorage.getItem(VISIT_KEY) ?? "";
      sessionStorage.setItem(BASE_KEY, base);
      localStorage.setItem(VISIT_KEY, JSON.stringify({ date: today(), week: weeks[0] } satisfies Visit));
      setLast(parse(base));
    } catch {
      // 저장소를 막아 둔 브라우저에서는 알리지 않는다.
    }
  }, [weeks]);
  if (!last || last.date === today()) return null;
  const added = newWeeksSince(weeks, last.week);
  return (
    <b className="since">
      {added > 0 ? `지난 방문(${korean(last.date)}) 뒤 새 측정 주 ${added}개가 들어왔습니다. ` : `지난 방문(${korean(last.date)}) 뒤 새 측정 주는 아직 없습니다. `}
    </b>
  );
}
