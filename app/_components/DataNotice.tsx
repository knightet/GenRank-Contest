"use client";

import { useEffect, useState } from "react";
import { addDays, daysUntil, korean, today } from "@/lib/check/dates";
import { FAILED } from "@/lib/notices";

/** 새 측정 주는 7일 뒤에 시작하고, 수집은 그다음 날 한다. 하루를 더 기다렸다가 알린다. */
const LATE_DAYS = 9;

/** 저장한 데이터가 밀렸거나 지난 수집이 실패했으면 모든 화면 위에 알린다. */
export function DataNotice({ latest, failure }: { latest: string | null; failure: { date: string; reason: string } | null }) {
  const [late, setLate] = useState(false);
  useEffect(() => setLate(latest !== null && daysUntil(latest, today()) >= LATE_DAYS), [latest]);
  if (!latest || (!failure && !late)) return null;
  return (
    <p className="data-notice" role="status">
      {failure ? FAILED.collect(korean(failure.date), failure.reason) : FAILED.lateWeek(korean(addDays(latest, 7)))}
      {FAILED.stillWorks(korean(latest))}
    </p>
  );
}
