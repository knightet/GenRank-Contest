"use client";

import { FAILED } from "@/lib/notices";
import { useEffect, useState } from "react";

/** 인터넷이 끊기면 모든 화면 위에 알리고, 담아 둔 화면으로 재기를 이어 가게 한다(public/sw.js). */
export function Offline() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      // 처음 연 화면이 이미 받은 글꼴과 스크립트도 담아 두게 알린다.
      Promise.all([navigator.serviceWorker.ready, document.fonts.ready])
        .then(([registration]) => {
          const keep = performance.getEntriesByType("resource").map((e) => e.name).filter((name) => name.startsWith(`${location.origin}/_next/static/`));
          registration.active?.postMessage({ keep });
        })
        .catch(() => undefined);
    }
    const update = () => setOffline(!navigator.onLine);
    update();
    addEventListener("online", update);
    addEventListener("offline", update);
    return () => {
      removeEventListener("online", update);
      removeEventListener("offline", update);
    };
  }, []);
  return offline ? <p className="data-notice" role="status">{FAILED.offline}</p> : null;
}
