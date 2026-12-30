"use client";

import { useState } from "react";
import { korean } from "@/lib/check/dates";
import type { GradeId } from "@/lib/check/grade";

/** 결과를 본 뒤 할 일. 교체할 때가 가까우면 가게부터, 아니면 다음 점검일부터 권한다. */
export function NextSteps({ grade, memo, date, region }: { grade: GradeId; memo: string; date: string; region: string | null }) {
  const [sent, setSent] = useState("");
  const urgent = grade === "soon" || grade === "now";

  async function send() {
    try {
      if (navigator.share) await navigator.share({ text: memo });
      else {
        await navigator.clipboard.writeText(memo);
        setSent("복사했습니다. 문자나 메신저에 붙여 넣으세요.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setSent("보내지 못했습니다. 아래 글을 길게 눌러 복사하세요.");
    }
  }

  const shop = <li key="shop"><a className={urgent ? "button primary wide" : "button wide"} href="#shops">{region ? `${region} 가게 고르기` : "가까운 가게 찾기"}</a></li>;
  const calendar = date && <li key="calendar"><a className={urgent ? "button wide" : "button primary wide"} href={`/calendar?date=${date}`}>{korean(date)}에 다시 재기, 달력에 넣기</a></li>;
  return (
    <section className="steps">
      <h2>이제 할 일</h2>
      <ol>{urgent ? [shop, calendar] : [calendar, shop]}</ol>
      <details>
        <summary>가게에 보낼 글</summary>
        <pre>{memo}</pre>
        <button type="button" onClick={send}>이 글 보내기</button>
        {sent && <p role="status">{sent}</p>}
      </details>
    </section>
  );
}
