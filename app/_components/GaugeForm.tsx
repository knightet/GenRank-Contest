"use client";

import { useState, type FormEvent } from "react";
import type { Light, TestRecord } from "@/lib/measure/records";

export function GaugeForm({ coinMm, onAdd }: { coinMm: number; onAdd: (record: Omit<TestRecord, "id">) => void }) {
  const [gauge, setGauge] = useState("");
  const [label, setLabel] = useState("");
  const [light, setLight] = useState<Light>("낮");
  const gaugeMm = Number(gauge.replace(",", "."));
  const gaugeOk = gauge.trim() !== "" && gaugeMm >= 0 && gaugeMm <= 12;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (gaugeOk) onAdd({ label: label.trim(), light, coinMm, gaugeMm });
  }

  return (
    <form onSubmit={submit}>
      <label>
        게이지 값 (mm)
        <input inputMode="decimal" value={gauge} onChange={(e) => setGauge(e.target.value)} placeholder="예: 3.4" aria-invalid={gauge !== "" && !gaugeOk} />
      </label>
      <label>
        타이어 이름
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="예: 우리 차 앞 왼쪽" maxLength={30} />
      </label>
      <div className="modes" role="group" aria-label="밝기">
        {(["낮", "밤"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={light === v} onClick={() => setLight(v)}>{v}</button>
        ))}
      </div>
      {gauge !== "" && !gaugeOk && <p className="warn">0에서 12 사이의 숫자로 적어 주세요.</p>}
      <button type="submit" className="primary wide" disabled={!gaugeOk}>표에 넣기</button>
    </form>
  );
}
