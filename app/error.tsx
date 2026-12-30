"use client";

import { FAILED } from "@/lib/notices";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>{FAILED.page}</h1>
      <p>이 휴대폰에 저장한 측정값은 그대로 있습니다. 인터넷 연결을 확인하고 다시 열어 주세요.</p>
      <button type="button" className="primary wide" onClick={reset}>다시 열기</button>
      <a className="button wide" href="/">처음 화면으로</a>
    </main>
  );
}
