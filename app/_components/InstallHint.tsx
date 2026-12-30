"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };

/** 홈 화면에 추가하는 길을 알린다. 이미 추가해 연 화면에서는 보이지 않는다. */
export function InstallHint() {
  const [ask, setAsk] = useState<InstallEvent | null>(null);
  const [how, setHow] = useState<"" | "ios" | "menu">("");

  useEffect(() => {
    if (matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone) return;
    setHow(/iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : "menu");
    const ready = (e: Event) => {
      e.preventDefault();
      setAsk(e as InstallEvent);
    };
    const done = () => {
      setAsk(null);
      setHow("");
    };
    addEventListener("beforeinstallprompt", ready);
    addEventListener("appinstalled", done);
    return () => {
      removeEventListener("beforeinstallprompt", ready);
      removeEventListener("appinstalled", done);
    };
  }, []);

  if (!how) return null;
  return (
    <div className="install">
      {ask ? (
        <button type="button" className="wide" onClick={() => ask.prompt()}>홈 화면에 추가하기</button>
      ) : (
        <p className="dim">{how === "ios" ? "공유 버튼을 누르고 “홈 화면에 추가”를 고르면 앱처럼 바로 열립니다." : "브라우저 메뉴에서 “홈 화면에 추가”를 고르면 앱처럼 바로 열립니다."}</p>
      )}
      <p className="dim">한 번 연 뒤에는 인터넷이 끊긴 지하 주차장에서도 재기와 지난 기록이 열립니다.</p>
    </div>
  );
}
