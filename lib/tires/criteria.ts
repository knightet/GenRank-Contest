import { evidence, type Evidence } from "./findings";
import type { WeekFile } from "./types";

export type Criterion = {
  /** 교체하라고 말한 깊이. null이면 "새 타이어의 절반" */
  mm: number | null;
  answers: number;
  services: { name: string; answers: number }[];
  /** 이 기준을 가장 최근에 말한 문장 */
  example: Evidence | null;
};

/** AI 답변이 말한 교체 기준을 깊은 것부터 묶는다. "절반"은 맨 뒤에 둔다. */
export function replacementCriteria(weeks: WeekFile[]): Criterion[] {
  const groups = new Map<number | null, Map<string, number>>();
  const add = (mm: number | null, service: string) => {
    const services = groups.get(mm) ?? new Map<string, number>();
    groups.set(mm, services.set(service, (services.get(service) ?? 0) + 1));
  };
  for (const a of weeks.flatMap((w) => w.questions).flatMap((q) => q.answers)) {
    if (a.replaceMm !== null) add(a.replaceMm, a.service);
    else if (a.replaceHalf) add(null, a.service);
  }
  const said = evidence(weeks);
  return [...groups]
    .map(([mm, services]) => ({
      mm,
      answers: [...services.values()].reduce((s, n) => s + n, 0),
      services: [...services].map(([name, answers]) => ({ name, answers })).sort((a, b) => b.answers - a.answers),
      example: said.find((e) => e.mm === mm) ?? null,
    }))
    .sort((a, b) => (b.mm ?? -1) - (a.mm ?? -1));
}

/** 내 깊이로 보면 교체하라는 답변과 아직이라는 답변이 몇 편인지 센다. 절반 기준은 새 타이어 깊이를 몰라 뺀다. */
/** 숫자로 기준을 말한 답변을 한 편씩 늘어놓는다. 깊은 기준부터다. */
export function votes(criteria: Criterion[], depthMm: number): { mm: number; service: string; replace: boolean }[] {
  return criteria.flatMap((c) => (c.mm === null ? [] : c.services.flatMap((s) => Array.from({ length: s.answers }, () => ({ mm: c.mm!, service: s.name, replace: depthMm <= c.mm! })))));
}

export function compareDepth(criteria: Criterion[], depthMm: number) {
  const sum = (list: Criterion[]) => list.reduce((s, c) => s + c.answers, 0);
  const numbered = criteria.filter((c) => c.mm !== null);
  const replace = sum(numbered.filter((c) => depthMm <= c.mm!));
  return { total: sum(numbered), replace, notYet: sum(numbered) - replace };
}
