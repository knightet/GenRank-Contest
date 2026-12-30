"use client";

import { useState, type ChangeEvent } from "react";
import type { Log } from "@/lib/check/history";
import { fromCsv, toCsv } from "@/lib/check/log";

const MAX_BYTES = 1_000_000;

/** 기록을 파일로 내보내고 다시 읽는다. 파일은 기기 안에서만 다룬다. now가 비어 있으면 아직 준비 중이라 막아 둔다. */
export function Backup({ log, now, onImport }: { log: Log; now: string; onImport: (file: Log) => void }) {
  const [message, setMessage] = useState("");
  const empty = log.readings.length === 0;

  async function keep() {
    const file = new File([toCsv(log)], `타이어-기록-${now}.csv`, { type: "text/csv" });
    // 휴대폰에서는 공유 창으로 파일 앱이나 메신저에 바로 보낸다.
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return setMessage("기록 파일을 보냈습니다.");
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage("기록 파일을 내려받았습니다.");
  }

  async function open(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const read = file.size <= MAX_BYTES ? fromCsv(await file.text().catch(() => "")) : null;
    input.value = "";
    if (!read) return setMessage("이 파일에서 타이어 기록을 찾지 못했습니다. 이 사이트에서 보관한 파일인지 확인하세요.");
    onImport(read.log);
    setMessage(`측정값 ${read.log.readings.length}개를 불러왔습니다.${read.skipped > 0 ? ` 읽지 못한 ${read.skipped}줄은 뺐습니다.` : ""}`);
  }

  return (
    <div className="backup">
      <p className="dim">{empty ? "다른 휴대폰이나 브라우저에서 보관한 기록이 있으면 이어서 쓸 수 있습니다." : "기록은 이 브라우저에만 있습니다. 오래 열지 않으면 휴대폰이 지울 수 있으니 파일로 보관해 두세요."}</p>
      <div className="row">
        {!empty && <button type="button" className="small" onClick={keep}>파일로 보관하기</button>}
        <label className="button small">보관한 기록 불러오기<input type="file" accept=".csv,text/csv,text/comma-separated-values,text/plain" disabled={!now} onChange={open} /></label>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
