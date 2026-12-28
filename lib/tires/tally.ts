import type { AnswerRecord, WeekFile } from "./types";

export type Tally = { total: number; criteria: number; method: number; pressure: number };

function count(answers: AnswerRecord[]): Tally {
  return {
    total: answers.length,
    criteria: answers.filter((a) => a.criteria).length,
    method: answers.filter((a) => a.method).length,
    pressure: answers.filter((a) => a.pressure).length,
  };
}

function group(pairs: [string, AnswerRecord][]): { name: string; tally: Tally }[] {
  const groups = new Map<string, AnswerRecord[]>();
  for (const [name, answer] of pairs) groups.set(name, [...(groups.get(name) ?? []), answer]);
  return [...groups].map(([name, answers]) => ({ name, tally: count(answers) }));
}

export function tallyAnswers(weeks: WeekFile[]) {
  const questions = weeks.flatMap((w) => w.questions);
  return {
    all: count(questions.flatMap((q) => q.answers)),
    byQuestion: group(questions.flatMap((q) => q.answers.map((a): [string, AnswerRecord] => [q.text, a]))),
    byService: group(questions.flatMap((q) => q.answers.map((a): [string, AnswerRecord] => [a.service, a]))),
  };
}
