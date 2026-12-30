/** 신용카드와 교통카드의 짧은 쪽 길이(ISO/IEC 7810 ID-1). 화면의 크기를 이 길이에 맞춘다. */
export const CARD_SHORT_MM = 53.98;
/** 휴대폰 화면에서 나올 수 있는 1mm의 화면 점 수. 이 밖이면 잘못 맞춘 것으로 본다. */
const SCALE_RANGE = [4, 10];
/** 맞추기 전에 보여 줄 크기. 요즘 휴대폰 대부분이 1mm에 6.3점쯤이다. */
export const START_SCALE = 6.3;
/** 화면으로 읽는 가장 깊은 홈. 새 타이어가 8mm쯤이다. */
export const MAX_DEPTH_MM = 12;

/** 카드의 짧은 쪽에 맞춘 띠의 길이로 1mm가 화면 몇 점인지 구한다. */
export const scaleOf = (cardPx: number) => cardPx / CARD_SHORT_MM;
export const validScale = (scale: unknown): scale is number => typeof scale === "number" && scale >= SCALE_RANGE[0] && scale <= SCALE_RANGE[1];
/** 저장해 둔 값. 없거나 이상하면 null이라 다시 맞추게 한다. */
export function parseScale(saved: string | null): number | null {
  const scale = saved === null ? NaN : Number(saved);
  return validScale(scale) ? scale : null;
}
/** 띠를 끝까지 줄이거나 늘려도 쓸 수 있는 크기가 되게 안쪽으로 맞춘다. */
export const cardPxRange = (): [number, number] => [Math.ceil(SCALE_RANGE[0] * CARD_SHORT_MM), Math.floor(SCALE_RANGE[1] * CARD_SHORT_MM)];
/** 선 사이의 화면 점을 mm로. 화면에 보이는 값과 같게 소수 한 자리로 맞춘다. */
export const depthOf = (px: number, scale: number) => Math.round((px / scale) * 10) / 10;
