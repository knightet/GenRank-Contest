"use client";

import { FAILED, WAITING } from "@/lib/notices";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { findCard, measureStep, type MeasureError, type Point } from "@/lib/measure/cardStep";
import { drawPracticePhoto, PRACTICE_DEPTH_MM } from "@/lib/measure/practicePhoto";
import { MARK_COUNT, PhotoMarker, type MarkMode, type Photo } from "./PhotoMarker";

const ERROR_TEXT: Record<MeasureError, string> = {
  "not-card": "누른 네 곳이 카드 모양이 아닙니다. 앞에 보이는 카드의 모서리에 맞춰 점을 옮겨 주세요.",
  "too-oblique": "너무 비스듬히 찍혔거나 모서리 점이 어긋났습니다. 점을 옮겨도 그대로면 카드 바로 위에서 다시 찍어 주세요.",
  "ends-off-edge": "두 점이 카드 끝에 있지 않습니다. 앞 카드의 끝과 그 바깥으로 나온 뒤 카드의 끝을 눌러 주세요.",
  "ends-apart": "두 점이 옆으로 너무 떨어져 있습니다. 같은 쪽 가운데에서 나란히 눌러 주세요.",
};
const NO_MARKS: Record<MarkMode, Point[]> = { corners: [], ends: [] };

/** 사진에서 홈 깊이를 잰다. 값이 나오면 children으로 다음에 할 일을 그린다. 다시 시작하려면 key를 바꾼다. */
export function CardMeasure({ children, afterPractice }: { children: (depthMm: number) => ReactNode; afterPractice?: (depthMm: number) => ReactNode }) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [practice, setPractice] = useState(false);
  const [mode, setMode] = useState<MarkMode>("corners");
  const [marks, setMarks] = useState(NO_MARKS);
  const [message, setMessage] = useState("");
  const [opening, setOpening] = useState(false);
  const request = useRef(0);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  async function open(blob: Blob, isPractice: boolean) {
    const id = ++request.current;
    setOpening(true);
    setMessage("");
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      if (id !== request.current) return;
      setOpening(false);
      setMessage(FAILED.photo);
      return;
    }
    if (id !== request.current) return URL.revokeObjectURL(url);
    setOpening(false);
    setPhoto({ url, width: img.naturalWidth, height: img.naturalHeight });
    setPractice(isPractice);
    setMode("corners");
    setMarks(NO_MARKS);
    setMessage("");
  }

  function choose(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void open(file, false);
  }

  async function startPractice() {
    const blob = await drawPracticePhoto();
    if (blob) await open(blob, true);
    else setMessage("이 브라우저에서는 연습 그림을 만들 수 없습니다.");
  }

  const { corners, ends } = marks;
  const found = photo && corners.length === MARK_COUNT.corners ? findCard(corners, photo) : null;
  const card = found?.ok ? found.card : null;
  const result = card && ends.length === MARK_COUNT.ends ? measureStep(card, [ends[0], ends[1]]) : null;
  const error = (found && !found.ok && found.error) || (result && !result.ok && result.error);
  // 화면에 보이는 값과 표에 적히는 값이 같도록 소수 한 자리로 맞춘다.
  const depth = result?.ok ? Math.round(result.depthMm * 10) / 10 : null;

  const hint =
    mode === "corners"
      ? corners.length < MARK_COUNT.corners
        ? `앞에 보이는 카드의 둥근 모서리 네 곳을 누르세요. ${corners.length}/${MARK_COUNT.corners}`
        : "초록 선이 앞 카드의 가장자리와 겹치는지 보고, 어긋난 점은 끌어서 옮기세요."
      : ends.length < MARK_COUNT.ends
        ? ends.length === 0
          ? "카드가 어긋난 쪽 가운데에서 앞 카드의 끝을 누르세요. 누른 곳이 확대됩니다. 0/2"
          : "이제 바로 옆 뒤 카드의 끝을 누르세요. 1/2"
        : "두 점이 카드 끝에 정확히 있는지 보고, 어긋난 점은 끌어서 옮기세요.";

  return (
    <>
      <div className="choices">
        <label className="button primary">
          {photo ? "다시 찍기" : "카드 찍기"}
          <input type="file" accept="image/*" capture="environment" onChange={choose} />
        </label>
        <label className="button">
          앨범에서 고르기
          <input type="file" accept="image/*" onChange={choose} />
        </label>
        {!photo && <button type="button" onClick={startPractice}>그림으로 연습</button>}
      </div>
      {opening && <p role="status">{WAITING.photo}</p>}
      {message && <p className="warn" role="alert">{message}</p>}

      {photo && (
        <>
          <div className="modes" role="group" aria-label="누를 곳">
            <button type="button" aria-pressed={mode === "corners"} onClick={() => setMode("corners")}>1. 앞 카드 모서리</button>
            <button type="button" aria-pressed={mode === "ends"} onClick={() => setMode("ends")}>2. 두 카드 끝</button>
          </div>
          <p className="hint" aria-live="polite">{hint}</p>
          <PhotoMarker photo={photo} mode={mode} marks={marks} outline={card?.outline ?? null} onChange={(m, points) => setMarks((old) => ({ ...old, [m]: points }))} />
          {mode === "corners" && card && ends.length < MARK_COUNT.ends && (
            <button type="button" className="primary wide" onClick={() => setMode("ends")}>다음: 두 카드 끝 누르기</button>
          )}
          {error && <p className="warn" role="alert">{ERROR_TEXT[error]}</p>}
          {depth !== null && (
            <div className="result">
              <p className="depth"><span data-testid="depth">{depth.toFixed(1)}</span> mm</p>
              {practice ? <><p>연습 그림의 정답은 {PRACTICE_DEPTH_MM}mm입니다. 연습 값은 저장하지 않습니다.</p>{afterPractice?.(depth)}</> : children(depth)}
            </div>
          )}
        </>
      )}
    </>
  );
}
