"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import type { Ellipse, Point } from "@/lib/measure/coinDepth";

export type MarkMode = "rim" | "surface";
export type Photo = { url: string; width: number; height: number };

type View = { scale: number; x: number; y: number };
type Gesture =
  | { kind: "drag"; pointer: number; mode: MarkMode; index: number; created: boolean; offset: Point }
  | { kind: "pinch"; distance: number; anchor: Point; scale: number }
  | null;

const GRAB_PX = 26;
const LOUPE_PX = 132;
const LOUPE_ZOOM = 3;

type Props = {
  photo: Photo;
  mode: MarkMode;
  rim: Point[];
  surface: Point[];
  ellipse: Ellipse | null;
  onRim: (points: Point[]) => void;
  onSurface: (points: Point[]) => void;
};

export function PhotoMarker({ photo, mode, rim, surface, ellipse, onRim, onSurface }: Props) {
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
  const setPoints = (m: MarkMode, points: Point[]) => (m === "rim" ? onRim(points) : onSurface(points));
  const pointsOf = (m: MarkMode) => (m === "rim" ? rim : surface);

  function down(e: PointerEvent) {
    if (view.scale === 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = local(e);
    pointers.current.set(e.pointerId, at);

    if (pointers.current.size === 2) {
      const g = gesture.current;
      if (g?.kind === "drag" && g.created) setPoints(g.mode, pointsOf(g.mode).filter((_, i) => i !== g.index));
      setActive(null);
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      gesture.current = { kind: "pinch", distance: Math.hypot(a.x - b.x, a.y - b.y), anchor: toPhoto(mid), scale: view.scale };
      return;
    }
    if (pointers.current.size > 2) return;

    const points = pointsOf(mode);
    let index = -1;
    let best = GRAB_PX;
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
    if (mode === "surface" && points.length >= 2) return;
    const p = toPhoto(at);
    setPoints(mode, [...points, p]);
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
      setPoints(g.mode, pointsOf(g.mode).map((old, i) => (i === g.index ? p : old)));
      setActive(p);
    }
  }

  function up(e: PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0 || gesture.current?.kind === "drag") gesture.current = null;
    setActive(null);
  }

  const center = () => ({ x: box.current!.clientWidth / 2, y: box.current!.clientHeight / 2 });
  const loupeScale = view.scale * LOUPE_ZOOM;
  const activeScreen = active && toScreen(active);
  const loupeOnRight = activeScreen !== null && activeScreen.x < (box.current?.clientWidth ?? 0) / 2;
  const line = surface.length === 2 ? surface.map(toScreen) : null;
  const oval = ellipse && { ...toScreen(ellipse.center), rx: ellipse.semiMajor * view.scale, ry: ellipse.semiMinor * view.scale };

  return (
    <div>
      <div className="stage" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-testid="stage">
        {/* 올린 사진은 기기 안의 blob 주소라 next/image를 쓸 수 없다. */}
        <img
          src={photo.url}
          alt="올린 동전 사진"
          draggable={false}
          style={{ width: photo.width, height: photo.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        />
        <svg aria-hidden="true">
          {oval && (
            <ellipse cx={oval.x} cy={oval.y} rx={oval.rx} ry={oval.ry} transform={`rotate(${(ellipse.angle * 180) / Math.PI} ${oval.x} ${oval.y})`} className="mark-oval" />
          )}
          {line && <line x1={line[0].x} y1={line[0].y} x2={line[1].x} y2={line[1].y} className="mark-line" />}
          {rim.map(toScreen).map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={mode === "rim" ? 8 : 5} className="mark-rim" />
          ))}
          {surface.map(toScreen).map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={mode === "surface" ? 8 : 5} className="mark-surface" />
          ))}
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
        <button type="button" disabled={pointsOf(mode).length === 0} onClick={() => setPoints(mode, pointsOf(mode).slice(0, -1))}>
          마지막 점 지우기
        </button>
      </div>
    </div>
  );
}
