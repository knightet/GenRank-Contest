import type { Point } from "./coinDepth";

export const PRACTICE_DEPTH_MM = 3.2;

/** 타이어 없이 누르는 법을 익히는 그림. 실제 타이어 사진이 아니다. */
export function drawPracticePhoto(): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1500;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  const { center, rx, ry, surfaceY } = PRACTICE_GEOMETRY;

  ctx.fillStyle = "#7b8085";
  ctx.fillRect(0, 0, 1200, 1500);
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#d5d8da";
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, rx - 22, ry - 24, 0, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#9da2a6";
  ctx.stroke();
  ctx.fillStyle = "#8d9296";
  ctx.font = "bold 200px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("100", center.x, center.y + 40);
  ctx.fillStyle = "#1d1f21";
  ctx.fillRect(0, surfaceY, 1200, 1500 - surfaceY);
  ctx.fillStyle = "#2b2e31";
  for (let x = 40; x < 1200; x += 290) ctx.fillRect(x, surfaceY + 60, 250, 420);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

const ry = 420;
export const PRACTICE_GEOMETRY: { center: Point; rx: number; ry: number; surfaceY: number } = {
  center: { x: 600, y: 620 },
  rx: ry * Math.cos((15 * Math.PI) / 180),
  ry,
  surfaceY: 620 + ry * (1 - PRACTICE_DEPTH_MM / 12),
};
