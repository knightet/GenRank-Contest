import type { WheelState } from "./history";

export type ShareCard = { date: string; grade: string; worst: { wheel: string; mm: number }; wheels: { wheel: string; mm: number | null }[] };

export function shareCard(states: WheelState[], grade: string, date: string): ShareCard | null {
  const measured = states.flatMap((s) => (s.current ? [{ wheel: s.wheel as string, mm: s.current.mm }] : []));
  if (measured.length === 0) return null;
  return { date, grade, worst: measured.reduce((a, b) => (b.mm < a.mm ? b : a)), wheels: states.map((s) => ({ wheel: s.wheel, mm: s.current?.mm ?? null })) };
}

/** 가족이나 친구에게 보내는 글. 받은 사람이 열면 같은 지역의 눈 예보부터 나온다. */
export function shareText(card: ShareCard, site: string, region: string | null): string {
  const [, month, day] = card.date.split("-").map(Number);
  return [
    `${month}월 ${day}일에 타이어 홈 깊이를 재 봤어요.`,
    card.wheels.filter((w) => w.mm !== null).map((w) => `${w.wheel} ${w.mm!.toFixed(1)}mm`).join(", "),
    `가장 얕은 ${card.worst.wheel} 바퀴가 ${card.worst.mm.toFixed(1)}mm입니다(${card.grade}).`,
    "지갑 속 카드로 잰 참고값이에요. 눈 오기 전에 한번 재 보세요.",
    region ? `${site}/?region=${region}` : site,
  ].join("\n");
}
