"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { fitEllipse, measureDepth, MIN_RIM_POINTS, type MeasureError, type Point } from "@/lib/measure/coinDepth";
import { drawPracticePhoto, PRACTICE_DEPTH_MM } from "@/lib/measure/practicePhoto";
import { PhotoMarker, type MarkMode, type Photo } from "./PhotoMarker";

const ERROR_TEXT: Record<MeasureError, string> = {
  "too-few-points": `동전 테두리를 ${MIN_RIM_POINTS}곳 이상 눌러 주세요.`,
  "not-ellipse": "누른 점이 동전 모양으로 이어지지 않습니다. 테두리에서 벗어난 점을 옮겨 주세요.",
  "too-oblique": "너무 비스듬히 찍혔거나 점이 어긋났습니다. 점을 옮겨도 그대로면 정면에서 다시 찍어 주세요.",
  "line-too-short": "표면 선의 두 점을 더 멀리 떨어뜨려 주세요.",
  "line-misses-coin": "표면 선이 동전을 지나지 않습니다. 동전이 홈에 잠기기 시작하는 높이에 맞춰 주세요.",
};

/** 사진에서 홈 깊이를 잰다. 값이 나오면 children으로 다음에 할 일을 그린다. 다시 시작하려면 key를 바꾼다. */
export function CoinMeasure({ children }: { children: (depthMm: number) => ReactNode }) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [practice, setPractice] = useState(false);
  const [mode, setMode] = useState<MarkMode>("rim");
  const [rim, setRim] = useState<Point[]>([]);
  const [surface, setSurface] = useState<Point[]>([]);
  const [message, setMessage] = useState("");
  const request = useRef(0);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  async function open(blob: Blob, isPractice: boolean) {
    const id = ++request.current;
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      if (id === request.current) setMessage("이 사진을 열 수 없습니다. JPG나 PNG 사진으로 다시 올려 주세요.");
      return;
    }
    if (id !== request.current) return URL.revokeObjectURL(url);
    setPhoto({ url, width: img.naturalWidth, height: img.naturalHeight });
    setPractice(isPractice);
    setMode("rim");
    setRim([]);
    setSurface([]);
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

  const result = surface.length === 2 ? measureDepth(rim, [surface[0], surface[1]]) : null;
  const ellipse = rim.length >= MIN_RIM_POINTS ? fitEllipse(rim) : null;
  // 화면에 보이는 값과 표에 적히는 값이 같도록 소수 한 자리로 맞춘다.
  const depth = result?.ok ? Math.round(result.depthMm * 10) / 10 : null;

  const hint =
    mode === "rim"
      ? rim.length < MIN_RIM_POINTS
        ? `보이는 동전 테두리를 넓게 퍼뜨려 누르세요. ${rim.length}/${MIN_RIM_POINTS}`
        : "초록 선이 동전 테두리와 겹치는지 보고, 어긋난 점은 끌어서 옮기세요."
      : surface.length < 2
        ? `동전이 잠기기 시작하는 타이어 표면을 동전 왼쪽과 오른쪽에서 한 번씩 누르세요. ${surface.length}/2`
        : "노란 선이 타이어 표면과 겹치는지 보고, 어긋난 점은 끌어서 옮기세요.";

  return (
    <>
      <div className="row">
        <label className="button primary">
          {photo ? "다시 찍기" : "동전 찍기"}
          <input type="file" accept="image/*" capture="environment" onChange={choose} />
        </label>
        <label className="button">
          앨범에서 고르기
          <input type="file" accept="image/*" onChange={choose} />
        </label>
        {!photo && <button type="button" onClick={startPractice}>그림으로 연습</button>}
      </div>
      {message && <p className="warn" role="alert">{message}</p>}

      {photo && (
        <>
          <div className="modes" role="group" aria-label="누를 곳">
            <button type="button" aria-pressed={mode === "rim"} onClick={() => setMode("rim")}>1. 동전 테두리</button>
            <button type="button" aria-pressed={mode === "surface"} onClick={() => setMode("surface")}>2. 타이어 표면 선</button>
          </div>
          <p className="hint" aria-live="polite">{hint}</p>
          <PhotoMarker photo={photo} mode={mode} rim={rim} surface={surface} ellipse={ellipse} onRim={setRim} onSurface={setSurface} />
          {mode === "rim" && rim.length >= MIN_RIM_POINTS && surface.length < 2 && (
            <button type="button" className="primary wide" onClick={() => setMode("surface")}>다음: 표면 선 누르기</button>
          )}
          {result && !result.ok && <p className="warn" role="alert">{ERROR_TEXT[result.error]}</p>}
          {depth !== null && (
            <div className="result">
              <p className="depth"><span data-testid="depth">{depth.toFixed(1)}</span> mm</p>
              {practice ? <p>연습 그림의 정답은 {PRACTICE_DEPTH_MM}mm입니다. 연습 값은 저장하지 않습니다.</p> : children(depth)}
            </div>
          )}
        </>
      )}
    </>
  );
}
