"use client";

import { useEffect, useState } from "react";

/** 3초가 지나도 받는 중이면 늦어진다고 알린다. */
export function useSlow(waiting: boolean, ms = 3000): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(timer);
  }, [waiting, ms]);
  return slow;
}
