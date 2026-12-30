import type { WheelState } from "./history";

/** ai: 숫자로 교체 기준을 말한 AI 답변 중 이 깊이를 교체로 보는 편수 (GenRank.com API 응답에서 센 값) */
export type ShareCard = { date: string; grade: string; worst: { wheel: string; mm: number }; wheels: { wheel: string; mm: number | null }[]; ai: { total: number; replace: number } | null };

/** 결과 그림과 글에 함께 적는 한 줄 */
export const aiLine = (ai: { total: number; replace: number }) => `AI 답변 ${ai.total}편 중 ${ai.replace}편의 기준으로는 교체`;

export function shareCard(states: WheelState[], grade: string, date: string, ai: ShareCard["ai"] = null): ShareCard | null {
  const measured = states.flatMap((s) => (s.current ? [{ wheel: s.wheel as string, mm: s.current.mm }] : []));
  if (measured.length === 0) return null;
  return { date, grade, worst: measured.reduce((a, b) => (b.mm < a.mm ? b : a)), wheels: states.map((s) => ({ wheel: s.wheel, mm: s.current?.mm ?? null })), ai: ai && ai.total > 0 ? ai : null };
}

/** 가족이나 친구에게 보내는 글. 받은 사람이 열면 같은 지역의 눈 예보부터 나온다. */
export function shareText(card: ShareCard, site: string, region: string | null): string {
  const [, month, day] = card.date.split("-").map(Number);
  return [
    `${month}월 ${day}일에 타이어 홈 깊이를 재 봤어요.`,
    card.wheels.filter((w) => w.mm !== null).map((w) => `${w.wheel} ${w.mm!.toFixed(1)}mm`).join(", "),
    `가장 얕은 ${card.worst.wheel} 바퀴가 ${card.worst.mm.toFixed(1)}mm입니다(${card.grade}).`,
    ...(card.ai ? [`${aiLine(card.ai)}였어요(GenRank.com이 모은 답변).`] : []),
    "지갑 속 카드로 잰 참고값이에요. 눈 오기 전에 한번 재 보세요.",
    region ? `${site}/?region=${region}` : site,
  ].join("\n");
}
