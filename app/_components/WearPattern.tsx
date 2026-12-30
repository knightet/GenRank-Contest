"use client";

import { parseGrooves, PATTERN_SOURCE, SPOTS, wearPattern, type Grooves, type SpotKey } from "@/lib/check/pattern";
import type { Wheel } from "@/lib/check/history";
import { useEffect, useState } from "react";

const KEY = "tire-grooves-v1";
const EMPTY: Record<SpotKey, string> = { inner: "", center: "", outer: "" };
const FULL_MM = 8;
const LEFT = [16, 44, 72];

/** 타이어를 자른 옆모습에 홈 세 줄을 적은 깊이만큼 판다. */
function Cut({ grooves }: { grooves: Grooves }) {
  const depth = (mm: number) => (Math.min(mm, FULL_MM) / FULL_MM) * 34;
  return (
    <svg viewBox="0 0 100 44" className="tread cut" role="img" aria-label={SPOTS.map(({ key, name }) => `${name} ${grooves[key].toFixed(1)}mm`).join(", ")}>
      <path className="tread-rubber" d={`M2 4${SPOTS.map(({ key }, i) => `H${LEFT[i]}V${4 + depth(grooves[key])}H${LEFT[i] + 12}V4`).join("")}H98V40H2Z`} />
    </svg>
  );
}

type Props = {
  wheel: Wheel;
  /** 이 바퀴에 지금 저장된 값 */
  saved?: number;
  /** 가장 얕은 곳을 이 바퀴의 값으로 저장한다. 예시 화면에서는 주지 않는다. */
  onSave?: (mm: number) => void;
  /** 예시로 보여 줄 값. 저장하지 않는다. */
  example?: Grooves;
};

/** 한 바퀴의 홈 세 줄을 적으면 닳은 모양과 살펴볼 곳을 알려 준다. 적은 값은 이 브라우저에만 남는다. */
export function WearPattern({ wheel, saved, onSave, example }: Props) {
  const [open, setOpen] = useState(Boolean(example));
  const [text, setText] = useState(example ? { inner: String(example.inner), center: String(example.center), outer: String(example.outer) } : EMPTY);

  useEffect(() => {
    if (example) return;
    try {
      const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, Record<SpotKey, string>>;
      if (all[wheel] && parseGrooves(all[wheel])) {
        setText(all[wheel]);
        setOpen(true);
      }
    } catch {
      // 저장소를 막아 둔 브라우저에서는 빈 칸으로 시작한다.
    }
  }, [wheel, example]);

  function change(key: SpotKey, value: string) {
    const next = { ...text, [key]: value };
    setText(next);
    if (example) return;
    try {
      const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
      localStorage.setItem(KEY, JSON.stringify({ ...all, [wheel]: next }));
    } catch {
      // 저장하지 못해도 이번에는 적은 값으로 알려 준다.
    }
  }

  if (!open) return <button type="button" className="wide" onClick={() => setOpen(true)}>홈 세 줄로 닳은 모양 보기</button>;

  const grooves = parseGrooves(text);
  const pattern = grooves && wearPattern(grooves);
  const filled = SPOTS.every(({ key }) => text[key].trim() !== "");
  return (
    <div className="pattern" role="group" aria-label={`${wheel} 바퀴의 닳은 모양`}>
      <h3>{wheel} 바퀴의 닳은 모양{example && " (예시 값)"}</h3>
      <p className="dim">굵은 세로 홈 세 줄을 각각 재서 적습니다. 차 쪽이 안쪽입니다. 위에서 사진이나 화면으로 잰 값을 옮겨 적으면 됩니다.</p>
      <div className="grooves">
        {SPOTS.map(({ key, name }) => (
          <label key={key}>
            {name}
            <span><input type="number" inputMode="decimal" min="0" max="12" step="0.1" value={text[key]} onChange={(e) => change(key, e.target.value)} />mm</span>
          </label>
        ))}
      </div>
      {filled && !grooves && <p className="warn">0에서 12 사이의 숫자로 적어 주세요.</p>}
      {grooves && pattern && (
        <div aria-live="polite">
          <Cut grooves={grooves} />
          <p className="pattern-name"><b>{pattern.name}</b></p>
          <p>{pattern.cause} {pattern.todo}</p>
          <p>
            가장 얕은 곳은 {pattern.shallowest.name} {pattern.shallowest.mm.toFixed(1)}mm입니다. 교체할 때는 가장 얕은 곳으로 정합니다.
            {saved !== undefined && pattern.shallowest.mm < saved && ` 지금 저장된 ${saved.toFixed(1)}mm보다 얕습니다.`}
          </p>
          {onSave && (saved === undefined || pattern.shallowest.mm < saved) && (
            <button type="button" className="primary wide" onClick={() => onSave(pattern.shallowest.mm)}>{wheel}에 {pattern.shallowest.mm.toFixed(1)}mm로 저장</button>
          )}
          <p className="dim">원인은 가능성입니다. 카드로 잰 값은 0.5mm쯤 어긋날 수 있어 1mm 넘는 차이만 봅니다. 닳는 까닭은 <a href={PATTERN_SOURCE.href} target="_blank" rel="noreferrer">{PATTERN_SOURCE.label}</a>를 따랐습니다.</p>
        </div>
      )}
    </div>
  );
}
