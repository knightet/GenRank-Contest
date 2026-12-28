"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { CARD_LONG_MM, CARD_SHORT_MM, type Point } from "@/lib/measure/cardStep";

export const MARK_COUNT = { corners: 4, ends: 2 } as const;
export type MarkMode = keyof typeof MARK_COUNT;
export type Photo = { url: string; width: number; height: number };

type View = { scale: number; x: number; y: number };
type Gesture =
  | { kind: "drag"; pointer: number; mode: MarkMode; index: number; created: boolean; offset: Point }
  | { kind: "pinch"; distance: number; anchor: Point; scale: number }
  | null;

const GRAB_PX = 26;
/** 점을 더 찍어야 할 때는 가까운 새 점을 찍을 수 있게 좁게 잡는다. */
const GRAB_WHILE_ADDING_PX = 12;
/** 카드 끝을 누를 때 화면 너비에 담는 길이 */
const CLOSE_UP_MM = 24;
const LOUPE_PX = 132;
const LOUPE_ZOOM = 5;

type Props = {
  photo: Photo;
  mode: MarkMode;
  marks: Record<MarkMode, Point[]>;
  /** 앞 카드의 가장자리. 누른 점이 맞는지 보여 준다. */
  outline: Point[] | null;
  onChange: (mode: MarkMode, points: Point[]) => void;
};

export function PhotoMarker({ photo, mode, marks, outline, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture>(null);
  const [view, setView] = useState<View>({ scale: 0, x: 0, y: 0 });
  const [active, setActive] = useState<Point | null>(null);

  const fit = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const scale = Math.min(el.clientWidth / photo.width, el.clientHeight / photo.height);
    setView({
      scale,
      x: (el.clientWidth - photo.width * scale) / 2,
      y: (el.clientHeight - photo.height * scale) / 2,
    });
  }, [photo]);

  useEffect(() => {
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [fit]);

  const zoomAt = useCallback((at: Point, factor: number) => {
    setView((v) => {
      const scale = Math.min(8, Math.max(0.02, v.scale * factor));
      const k = scale / v.scale;
      return { scale, x: at.x - (at.x - v.x) * k, y: at.y - (at.y - v.y) * k };
    });
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt({ x: e.clientX - r.left, y: e.clientY - r.top }, Math.exp(-e.deltaY / 400));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoomAt]);

  const toScreen = (p: Point): Point => ({ x: p.x * view.scale + view.x, y: p.y * view.scale + view.y });
  const toPhoto = (p: Point): Point => ({ x: (p.x - view.x) / view.scale, y: (p.y - view.y) / view.scale });
  const local = (e: PointerEvent): Point => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function down(e: PointerEvent) {
    if (view.scale === 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = local(e);
    pointers.current.set(e.pointerId, at);

    if (pointers.current.size === 2) {
      const g = gesture.current;
      if (g?.kind === "drag" && g.created) onChange(g.mode, marks[g.mode].filter((_, i) => i !== g.index));
      setActive(null);
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      gesture.current = { kind: "pinch", distance: Math.hypot(a.x - b.x, a.y - b.y), anchor: toPhoto(mid), scale: view.scale };
      return;
    }
    if (pointers.current.size > 2) return;

    const points = marks[mode];
    let index = -1;
    let best = points.length < MARK_COUNT[mode] ? GRAB_WHILE_ADDING_PX : GRAB_PX;
    points.forEach((p, i) => {
      const s = toScreen(p);
      const d = Math.hypot(s.x - at.x, s.y - at.y);
      if (d < best) [best, index] = [d, i];
    });
    if (index >= 0) {
      const s = toScreen(points[index]);
      gesture.current = { kind: "drag", pointer: e.pointerId, mode, index, created: false, offset: { x: s.x - at.x, y: s.y - at.y } };
      setActive(points[index]);
      return;
    }
    if (points.length >= MARK_COUNT[mode]) return;
    const p = toPhoto(at);
    onChange(mode, [...points, p]);
    gesture.current = { kind: "drag", pointer: e.pointerId, mode, index: points.length, created: true, offset: { x: 0, y: 0 } };
    setActive(p);
  }

  function move(e: PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    const at = local(e);
    pointers.current.set(e.pointerId, at);
    const g = gesture.current;
    if (g?.kind === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const scale = Math.min(8, Math.max(0.02, (g.scale * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(g.distance, 1)));
      setView({ scale, x: (a.x + b.x) / 2 - g.anchor.x * scale, y: (a.y + b.y) / 2 - g.anchor.y * scale });
    } else if (g?.kind === "drag" && g.pointer === e.pointerId) {
      const p = toPhoto({ x: at.x + g.offset.x, y: at.y + g.offset.y });
      onChange(g.mode, marks[g.mode].map((old, i) => (i === g.index ? p : old)));
      setActive(p);
    }
  }

  /** 두 카드의 끝은 몇 mm 차이라, 첫 점을 찍으면 그 자리를 크게 보여 준다. */
  function closeUp(at: Point) {
    if (!outline) return;
    const around = outline.reduce((sum, p, i) => sum + Math.hypot(p.x - outline[(i + 1) % 4].x, p.y - outline[(i + 1) % 4].y), 0);
    const pxPerMm = around / (2 * (CARD_LONG_MM + CARD_SHORT_MM));
    const { x, y } = center();
    const scale = Math.min(8, Math.max(view.scale, (2 * x) / (CLOSE_UP_MM * pxPerMm)));
    setView({ scale, x: x - at.x * scale, y: y - at.y * scale });
  }

  function up(e: PointerEvent) {
    const g = gesture.current;
    if (g?.kind === "drag" && g.created && g.mode === "ends" && g.index === 0) closeUp(marks.ends[0]);
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0 || gesture.current?.kind === "drag") gesture.current = null;
    setActive(null);
  }

  const center = () => ({ x: box.current!.clientWidth / 2, y: box.current!.clientHeight / 2 });
  const loupeScale = view.scale * LOUPE_ZOOM;
  const activeScreen = active && toScreen(active);
  const loupeOnRight = activeScreen !== null && activeScreen.x < (box.current?.clientWidth ?? 0) / 2;
  const [front, back] = marks.ends.map(toScreen);

  return (
    <div>
      <div className="stage" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-testid="stage">
        {/* 올린 사진은 기기 안의 blob 주소라 next/image를 쓸 수 없다. */}
        <img
          src={photo.url}
          alt="올린 카드 사진"
          draggable={false}
          style={{ width: photo.width, height: photo.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        />
        <svg aria-hidden="true">
          {outline && <polygon points={outline.map(toScreen).map((p) => `${p.x},${p.y}`).join(" ")} className="mark-outline" />}
          {back && <line x1={front.x} y1={front.y} x2={back.x} y2={back.y} className="mark-line" />}
          {(["corners", "ends"] as const).map((m) =>
            marks[m].map(toScreen).map((p, i) => <circle key={m + i} cx={p.x} cy={p.y} r={mode === m ? 8 : 5} className={`mark-${m}`} />),
          )}
        </svg>
        {active && (
          <div className={`loupe ${loupeOnRight ? "right" : "left"}`} aria-hidden="true" style={{ width: LOUPE_PX, height: LOUPE_PX }}>
            <img
              src={photo.url}
              alt=""
              style={{
                width: photo.width,
                height: photo.height,
                transform: `translate(${LOUPE_PX / 2 - active.x * loupeScale}px, ${LOUPE_PX / 2 - active.y * loupeScale}px) scale(${loupeScale})`,
              }}
            />
          </div>
        )}
      </div>
      <div className="row stage-tools">
        <button type="button" onClick={() => zoomAt(center(), 1.5)}>확대</button>
        <button type="button" onClick={() => zoomAt(center(), 1 / 1.5)}>축소</button>
        <button type="button" onClick={fit}>전체 보기</button>
        <button type="button" disabled={marks[mode].length === 0} onClick={() => onChange(mode, marks[mode].slice(0, -1))}>
          마지막 점 지우기
        </button>
      </div>
    </div>
  );
}
