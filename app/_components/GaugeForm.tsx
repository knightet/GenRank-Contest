"use client";

import { useState, type FormEvent } from "react";
import { CARD_THICKNESS_MM } from "@/lib/measure/cardStep";
import type { TestRecord } from "@/lib/measure/records";

export function GaugeForm({ photoMm, onAdd }: { photoMm: number; onAdd: (record: Omit<TestRecord, "id">) => void }) {
  const [text, setText] = useState("");
  const [label, setLabel] = useState("");
  const actualMm = Number(text.replace(",", "."));
  const valid = text.trim() !== "" && actualMm >= 0 && actualMm <= 12;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (valid) onAdd({ label: label.trim(), photoMm, actualMm });
  }

  return (
    <form onSubmit={submit}>
      <label>
        실제 깊이 (mm)
        <input inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} placeholder="예: 3.4" aria-invalid={text !== "" && !valid} />
      </label>
      <p className="dim">차에서는 게이지로 잰 값을, 집에서는 쌓은 카드 장수 × {CARD_THICKNESS_MM}을 적습니다. 4장이면 {(4 * CARD_THICKNESS_MM).toFixed(2)}입니다.</p>
      <label>
        잰 곳
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="예: 앞 왼쪽 안쪽 홈" maxLength={30} />
      </label>
      {text !== "" && !valid && <p className="warn">0에서 12 사이의 숫자로 적어 주세요.</p>}
      <button type="submit" className="primary wide" disabled={!valid}>표에 넣기</button>
    </form>
  );
}
