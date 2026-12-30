import { classify } from "../tires/classify";
import type { QuestionRecord } from "../tires/types";

/** GET /questions/{slug}/results 응답 중 쓰는 부분 */
export type QuestionResults = {
  question: { slug: string; text: string };
  week_start: string;
  models: { model_id: string; name: string }[];
  responses: {
    model_id: string;
    response_text: string | null;
    status: "ok" | "empty" | "failed";
    entities: { name: string; slug: string }[] | null;
  }[];
};

export function answered(r: QuestionResults["responses"][number]): r is typeof r & { response_text: string } {
  return r.status === "ok" && Boolean(r.response_text?.trim());
}

export function toQuestionRecord(res: QuestionResults): QuestionRecord {
  const names = new Map(res.models.map((m) => [m.model_id, m.name]));
  return {
    slug: res.question.slug,
    text: res.question.text,
    answers: res.responses.filter(answered).map((r) => ({
      serviceId: r.model_id,
      service: names.get(r.model_id) ?? r.model_id,
      ...classify(r.response_text),
      names: [...new Set((r.entities ?? []).map((e) => e.name.trim()).filter(Boolean))],
    })),
    brands: Object.fromEntries(res.responses.filter(answered).flatMap((r) => (r.entities ?? []).map((e) => [e.name.trim(), e.slug]))),
  };
}
