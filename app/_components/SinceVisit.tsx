"use client";

import { korean } from "@/lib/check/dates";
import { newWeeksSince } from "@/lib/tires/weekly";
import { useLastVisit } from "./useLastVisit";

/** 다시 온 사람에게 지난 방문 뒤 새 측정 주가 들어왔는지 알린다. */
export function SinceVisit({ weeks }: { weeks: string[] }) {
  const last = useLastVisit(weeks[0]);
  if (!last) return null;
  const added = newWeeksSince(weeks, last.week);
  return (
    <b className="since">
      {added > 0 ? `지난 방문(${korean(last.date)}) 뒤 새 측정 주 ${added}개가 들어왔습니다. ` : `지난 방문(${korean(last.date)}) 뒤 새 측정 주는 아직 없습니다. `}
    </b>
  );
}
