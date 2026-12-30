"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cardPxRange, depthOf, MAX_DEPTH_MM, parseScale, scaleOf, START_SCALE, CARD_SHORT_MM } from "@/lib/measure/screen";

const SCALE_KEY = "tire-screen-v1";
const [MIN_PX, MAX_PX] = cardPxRange();

/** 한 점씩 옮기는 버튼이 딸린 막대. 카드를 쥔 손이 화면을 건드려도 값이 튀지 않게, 화면을 끄는 대신 이것으로만 옮긴다. */
function Nudge({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const move = (by: number) => onChange(Math.min(max, Math.max(min, Math.round((value + by) / step) * step)));
  return (
    <div className="nudge">
      <button type="button" onClick={() => move(-step)} aria-label={`${label} 줄이기`}>−</button>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <button type="button" onClick={() => move(step)} aria-label={`${label} 늘리기`}>+</button>
    </div>
  );
}

/** 사진 없이 재기. 화면을 카드 크기에 한 번 맞추면 화면이 자가 된다. 값이 나오면 children으로 저장 버튼을 그린다. */
export function ScreenGauge({ children }: { children: (depthMm: number) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState<number | null>(null);
  const [cardPx, setCardPx] = useState(Math.round(START_SCALE * CARD_SHORT_MM));
  const [linePx, setLinePx] = useState(0);

  useEffect(() => {
    try {
      setScale(parseScale(localStorage.getItem(SCALE_KEY)));
    } catch {
      // 저장소를 막아 둔 브라우저에서는 열 때마다 맞춘다.
    }
  }, []);

  function fit() {
    const found = scaleOf(cardPx);
    setScale(found);
    setLinePx(Math.round(found * 3));
    try {
      localStorage.setItem(SCALE_KEY, String(found));
    } catch {
      // 저장하지 못해도 이번에는 잴 수 있다.
    }
  }

  if (!open) return <button type="button" className="wide" onClick={() => setOpen(true)}>사진 없이, 화면에 대고 재기</button>;

  if (scale === null) {
    return (
      <div className="screen-gauge">
        <h3>먼저 화면을 카드에 맞춥니다</h3>
        <p>카드를 화면에 올리고 <b>짧은 쪽</b>을 노란 띠 옆에 세워 대세요. 띠의 길이가 카드와 같아지게 맞춥니다. 한 번만 하면 됩니다.</p>
        <div className="fit"><i style={{ height: cardPx }} aria-hidden="true" /><span>카드의 짧은 쪽<br />{CARD_SHORT_MM}mm</span></div>
        <Nudge label="띠의 길이" value={cardPx} min={MIN_PX} max={MAX_PX} step={1} onChange={setCardPx} />
        <button type="button" className="primary wide" onClick={fit}>카드와 같아졌어요</button>
      </div>
    );
  }

  const depth = depthOf(linePx, scale);
  const maxPx = Math.round(scale * MAX_DEPTH_MM);
  return (
    <div className="screen-gauge">
      <h3>화면이 자가 됐습니다</h3>
      <ol>
        <li>카드 한 장을 타이어 홈 바닥까지 꽂습니다.</li>
        <li>타이어 표면과 만나는 자리를 엄지손톱으로 잡고 뺍니다.</li>
        <li>카드 끝을 흰 선에 대고, 노란 선을 손톱 자리까지 옮깁니다.</li>
      </ol>
      <div className="ruler" style={{ height: maxPx + 56 }} aria-hidden="true">
        <i className="base" /><span className="base-label">카드 끝</span>
        <i className="nail" style={{ top: 28 + linePx }} /><span className="nail-label" style={{ top: 28 + linePx }}>손톱</span>
      </div>
      <Nudge label="손톱 자리" value={linePx} min={0} max={maxPx} step={1} onChange={setLinePx} />
      <p className="reading" role="status"><b>{depth.toFixed(1)}</b>mm</p>
      {children(depth)}
      <p className="dim">손톱으로 잡은 자리를 읽는 값이라 어긋날 수 있습니다. 3mm 근처로 나오면 사진으로 한 번 더 재거나 가게에서 게이지로 확인하세요.</p>
      <button type="button" className="small" onClick={() => setScale(null)}>화면 다시 맞추기</button>
    </div>
  );
}
