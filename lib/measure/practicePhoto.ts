import { CARD_LONG_MM, CARD_SHORT_MM, CARD_THICKNESS_MM, focalPx, type Point } from "./cardStep";

export const PRACTICE_DEPTH_MM = 3.2;
export const PRACTICE_SIZE = { width: 1200, height: 1500 };
const PX_PER_MM = 12;
const TILT = (-5 * Math.PI) / 180;
/** 뒤 카드는 두께만큼 멀리 있어 조금 작게 보인다. */
const DISTANCE_MM = focalPx(PRACTICE_SIZE) / PX_PER_MM;
const BEHIND = DISTANCE_MM / (DISTANCE_MM + CARD_THICKNESS_MM);

/** 앞 카드의 왼쪽 위를 원점으로 한 mm 좌표를 연습 그림의 좌표로 바꾼다. */
export function practicePoint(xMm: number, yMm: number, behind = false): Point {
  const scale = PX_PER_MM * (behind ? BEHIND : 1);
  const x = (xMm - CARD_SHORT_MM / 2) * scale;
  const y = (yMm - CARD_LONG_MM / 2) * scale;
  return {
    x: PRACTICE_SIZE.width / 2 + x * Math.cos(TILT) - y * Math.sin(TILT),
    y: PRACTICE_SIZE.height / 2 + x * Math.sin(TILT) + y * Math.cos(TILT),
  };
}

/** 타이어 없이 누르는 법을 익히는 그림. 실제 카드 사진이 아니다. */
export function drawPracticePhoto(): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = PRACTICE_SIZE.width;
  canvas.height = PRACTICE_SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.fillStyle = "#55595d";
  ctx.fillRect(0, 0, PRACTICE_SIZE.width, PRACTICE_SIZE.height);
  ctx.translate(PRACTICE_SIZE.width / 2, PRACTICE_SIZE.height / 2);
  ctx.rotate(TILT);
  ctx.scale(PX_PER_MM, PX_PER_MM);
  ctx.textAlign = "center";
  const card = (downMm: number, scale: number, color: string) => {
    ctx.beginPath();
    ctx.roundRect((-CARD_SHORT_MM / 2) * scale, (downMm - CARD_LONG_MM / 2) * scale, CARD_SHORT_MM * scale, CARD_LONG_MM * scale, 3.18);
    ctx.fillStyle = color;
    ctx.fill();
  };
  card(PRACTICE_DEPTH_MM, BEHIND, "#e0a83c");
  card(0, 1, "#dfe6ea");
  ctx.fillStyle = "#6c757b";
  ctx.font = "bold 6px sans-serif";
  ctx.fillText("앞 카드", 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
