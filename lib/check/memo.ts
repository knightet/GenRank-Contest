import type { WheelState } from "./history";

/** 가게에 보여 주거나 보낼 글. 잰 바퀴만 적는다. */
export function shopMemo(states: WheelState[]): string {
  return [
    "타이어 점검 부탁드립니다.",
    ...states.flatMap(({ wheel, current }) => (current ? [`${wheel} ${current.mm.toFixed(1)}mm`] : [])),
    "카드로 잰 참고값이라, 게이지로 다시 확인해 주세요.",
  ].join("\n");
}
