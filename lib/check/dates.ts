import type { GradeId } from "./grade";

const pad = (n: number) => String(n).padStart(2, "0");
const format = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 기기 시간대의 오늘 (YYYY-MM-DD) */
export const today = (now = new Date()) => format(now);

export function parseDate(text: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return format(d) === text ? d : null;
}

export function addDays(date: string, days: number): string {
  const d = parseDate(date)!;
  d.setDate(d.getDate() + days);
  return format(d);
}

/** 한 달 뒤. 그 달에 없는 날이면 그 달의 마지막 날. */
export function addMonth(date: string): string {
  const d = parseDate(date)!;
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
  return format(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), lastDay)));
}

/** 이 서비스가 정한 간격이다. 교체 구간이면 2주, 나머지는 한 달. */
export function nextCheck(date: string, grade: GradeId): string {
  return grade === "soon" || grade === "now" ? addDays(date, 14) : addMonth(date);
}

export function korean(date: string): string {
  const d = parseDate(date)!;
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 두 날짜 사이의 날 수. 지났으면 음수. */
export const daysUntil = (from: string, to: string) => Math.round((parseDate(to)!.getTime() - parseDate(from)!.getTime()) / 86_400_000);
